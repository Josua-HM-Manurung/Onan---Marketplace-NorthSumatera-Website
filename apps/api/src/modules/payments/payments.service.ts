import { BadRequestException, Injectable, Logger, NotFoundException, OnApplicationBootstrap, OnApplicationShutdown, UnauthorizedException } from "@nestjs/common";
import { DataSource } from "typeorm";
import { many, one } from "../../common/sql";
import type { AuthUser } from "../auth/auth.types";
import { PAYMENT_EXPIRY_MINUTES } from "../checkout/checkout.service";
import { failPayment, markPaid } from "../orders/order-flow";
import { createSnapTransaction, getTransactionStatus, outcomeOf, verifySignature, type MidtransConfig, type MidtransNotification } from "./midtrans";

type PaymentRow = {
  id: string;
  code: string;
  user_id: string;
  status: string;
  gateway: "midtrans" | "simulation";
  total: number;
  snap_token: string | null;
  redirect_url: string | null;
  expires_at: string;
};

const PAYMENT_LABEL: Record<string, string> = {
  bank_transfer: "Transfer Virtual Account",
  echannel: "Mandiri Bill",
  qris: "QRIS",
  gopay: "GoPay",
  shopeepay: "ShopeePay",
  credit_card: "Kartu kredit",
  cstore: "Gerai retail",
  akulaku: "Akulaku",
  simulation: "Simulasi",
};

@Injectable()
export class PaymentsService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger("Payments");
  private timer: NodeJS.Timeout | null = null;

  constructor(private readonly db: DataSource) {}

  private config(): MidtransConfig | null {
    const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
    return serverKey ? { serverKey, production: process.env.MIDTRANS_PRODUCTION === "true" } : null;
  }

  onApplicationBootstrap() {
    this.logger.log(this.config() ? "Midtrans aktif (sandbox)" : "MIDTRANS_SERVER_KEY kosong → mode simulasi pembayaran");
    // Expire unpaid checkouts and auto-complete old shipments once a minute.
    this.timer = setInterval(() => void this.sweep().catch((e) => this.logger.error(`Sweeper: ${(e as Error).message}`)), 60_000);
    void this.sweep().catch(() => undefined);
  }

  onApplicationShutdown() {
    if (this.timer) clearInterval(this.timer);
  }

  async get(user: AuthUser, id: string) {
    const payment = await one<Record<string, unknown>>(
      this.db,
      `SELECT p.id, p.code, p.status, p.gateway, p.method, p.subtotal, p.shipping_total AS "shippingTotal", p.discount, p.total,
              p.expires_at AS "expiresAt", p.paid_at AS "paidAt", p.created_at AS "createdAt", (p.redirect_url IS NOT NULL) AS "started",
              v.code AS "voucherCode",
              (SELECT json_agg(json_build_object('id', o.id, 'code', o.code, 'status', o.status, 'total', o.total, 'storeName', s.name,
                  'itemCount', (SELECT sum(quantity) FROM order_items oi WHERE oi.order_id = o.id)) ORDER BY o.code)
               FROM orders o JOIN stores s ON s.id = o.store_id WHERE o.payment_id = p.id) AS orders
       FROM payments p LEFT JOIN vouchers v ON v.id = p.voucher_id
       WHERE p.id = $1 AND p.user_id = $2`,
      [id, user.id],
    );
    if (!payment) throw new NotFoundException("Tagihan tidak ditemukan");
    return payment;
  }

  private async own(user: AuthUser, id: string) {
    const payment = await one<PaymentRow>(this.db, `SELECT * FROM payments WHERE id = $1 AND user_id = $2`, [id, user.id]);
    if (!payment) throw new NotFoundException("Tagihan tidak ditemukan");
    return payment;
  }

  /** Starts (or resumes) payment. Midtrans: returns the Snap redirect URL. Simulation: nothing to redirect to. */
  async pay(user: AuthUser, id: string, webOrigin: string) {
    const payment = await this.own(user, id);
    if (payment.status !== "PENDING") throw new BadRequestException("Tagihan ini sudah tidak menunggu pembayaran");
    if (new Date(payment.expires_at).getTime() < Date.now()) throw new BadRequestException("Batas waktu pembayaran sudah lewat");
    if (payment.gateway === "simulation") return { simulation: true };
    if (payment.redirect_url) return { redirectUrl: payment.redirect_url };

    const config = this.config();
    if (!config) throw new BadRequestException("Midtrans belum dikonfigurasi di server");
    const buyer = await one<{ name: string; email: string; phone: string | null }>(this.db, `SELECT name, email, phone FROM users WHERE id = $1`, [user.id]);
    const minutesLeft = Math.max(1, Math.floor((new Date(payment.expires_at).getTime() - Date.now()) / 60_000));
    const snap = await createSnapTransaction(config, {
      orderId: payment.code,
      grossAmount: payment.total,
      customer: buyer!,
      finishUrl: `${webOrigin}/bayar/${payment.id}?selesai=1`,
      expiryMinutes: Math.min(minutesLeft, PAYMENT_EXPIRY_MINUTES),
    });
    await this.db.query(`UPDATE payments SET snap_token = $2, redirect_url = $3 WHERE id = $1`, [payment.id, snap.token, snap.redirect_url]);
    return { redirectUrl: snap.redirect_url };
  }

  /** Asks Midtrans for the latest status (used after the buyer returns from Snap, and by the sweeper). */
  async refresh(user: AuthUser, id: string) {
    const payment = await this.own(user, id);
    await this.sync(payment);
    return this.get(user, id);
  }

  private async sync(payment: PaymentRow) {
    const config = this.config();
    if (payment.gateway !== "midtrans" || !config || payment.status !== "PENDING") return;
    const status = await getTransactionStatus(config, payment.code);
    if (status) await this.apply(payment.id, status);
  }

  /** Applies a verified Midtrans status to our payment and orders. */
  private async apply(paymentId: string, status: MidtransNotification) {
    const outcome = outcomeOf(status.transaction_status, status.fraud_status);
    const method = PAYMENT_LABEL[status.payment_type ?? ""] ?? status.payment_type ?? null;
    await this.db.transaction(async (tx) => {
      if (outcome === "PAID") await markPaid(tx, paymentId, method, status);
      else if (outcome !== "PENDING") await failPayment(tx, paymentId, outcome, status);
    });
  }

  /** Webhook from Midtrans. Verifies the signature and the amount before trusting anything. */
  async notification(body: MidtransNotification) {
    const config = this.config();
    if (!config) throw new BadRequestException("Midtrans tidak aktif");
    if (!verifySignature(body, config.serverKey)) throw new UnauthorizedException("Signature tidak valid");
    const payment = await one<PaymentRow>(this.db, `SELECT * FROM payments WHERE code = $1`, [body.order_id]);
    if (!payment) return { ok: true, ignored: "unknown order" }; // e.g. Midtrans dashboard test notifications
    if (Math.round(Number(body.gross_amount)) !== payment.total) {
      this.logger.warn(`Nominal tidak cocok untuk ${payment.code}: ${body.gross_amount} ≠ ${payment.total}`);
      throw new BadRequestException("Nominal tidak cocok");
    }
    await this.apply(payment.id, body);
    return { ok: true };
  }

  /** Simulation mode only: lets the buyer finish a payment without a gateway. */
  async simulate(user: AuthUser, id: string, result: "success" | "failure") {
    const payment = await this.own(user, id);
    if (payment.gateway !== "simulation") throw new BadRequestException("Tagihan ini dibayar lewat Midtrans");
    await this.db.transaction(async (tx) => {
      if (result === "success") await markPaid(tx, payment.id, PAYMENT_LABEL.simulation, { simulated: true });
      else await failPayment(tx, payment.id, "FAILED", { simulated: true });
    });
    return this.get(user, id);
  }

  async cancel(user: AuthUser, id: string) {
    const payment = await this.own(user, id);
    await this.sync(payment); // don't cancel something that was just paid
    await this.db.transaction((tx) => failPayment(tx, payment.id, "CANCELLED"));
    return this.get(user, id);
  }

  /** Expires unpaid checkouts (after one last status check) and completes shipments the buyer never confirmed. */
  async sweep() {
    const expired = await many<PaymentRow>(this.db, `SELECT * FROM payments WHERE status = 'PENDING' AND expires_at < now() LIMIT 50`);
    for (const payment of expired) {
      await this.sync(payment).catch(() => undefined);
      await this.db.transaction((tx) => failPayment(tx, payment.id, "EXPIRED"));
    }
    const completed = await many<{ id: string }>(
      this.db,
      `UPDATE orders SET status = 'COMPLETED', completed_at = now()
       WHERE status = 'SHIPPED' AND shipped_at < now() - interval '7 days' RETURNING id`,
    );
    for (const order of completed) {
      await this.db.query(`INSERT INTO order_events (order_id, status, note) VALUES ($1, 'COMPLETED', 'Selesai otomatis 7 hari setelah dikirim')`, [order.id]);
    }
    if (expired.length || completed.length) this.logger.log(`${expired.length} tagihan kedaluwarsa, ${completed.length} pesanan selesai otomatis`);
  }
}
