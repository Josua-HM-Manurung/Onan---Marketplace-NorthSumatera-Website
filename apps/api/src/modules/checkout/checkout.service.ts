import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { DataSource } from "typeorm";
import { allocate, voucherDiscount } from "../../common/pricing";
import { quoteShipping, type ShippingService } from "../../common/shipping";
import { orderCode, paymentCode } from "../../common/slug";
import { many, one, type Queryable } from "../../common/sql";
import type { AuthUser } from "../auth/auth.types";
import { effectivePrice, loadLines, unavailableReason, type Line } from "../cart/cart.service";
import { addEvent } from "../orders/order-flow";

export type CheckoutInput = {
  addressId?: string;
  voucherCode?: string;
  shipping?: Record<string, string>;
  notes?: Record<string, string>;
};

type Address = { id: string; recipient: string; phone: string; province: string; city: string; district: string; postal_code: string; street: string; label: string };
type Voucher = { id: string; code: string; description: string; type: "PERCENT" | "FIXED"; value: number; max_discount: number | null; min_spend: number; quota: number | null; used: number; per_user_limit: number };

export const PAYMENT_EXPIRY_MINUTES = Number(process.env.PAYMENT_EXPIRY_MINUTES ?? 60);
export const gatewayName = () => (process.env.MIDTRANS_SERVER_KEY?.trim() ? "midtrans" : "simulation");

@Injectable()
export class CheckoutService {
  constructor(private readonly db: DataSource) {}

  private async selectedCart(db: Queryable, userId: string) {
    const rows = await many<{ variant_id: string; quantity: number }>(
      db,
      `SELECT variant_id, quantity FROM cart_items WHERE user_id = $1 AND selected ORDER BY created_at`,
      [userId],
    );
    const lines = await loadLines(db, rows.map((r) => r.variant_id));
    return rows.map((row) => ({ line: lines.get(row.variant_id)!, quantity: row.quantity })).filter((row) => row.line);
  }

  private async address(db: Queryable, userId: string, addressId?: string) {
    return one<Address>(
      db,
      addressId
        ? `SELECT * FROM addresses WHERE user_id = $1 AND id = $2`
        : `SELECT * FROM addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at LIMIT 1`,
      addressId ? [userId, addressId] : [userId],
    );
  }

  /** Validates a voucher code for this user and subtotal. Returns the voucher and discount, or a reason. */
  private async voucher(db: Queryable, userId: string, code: string | undefined, subtotal: number) {
    if (!code?.trim()) return { voucher: null, discount: 0, message: null as string | null };
    const voucher = await one<Voucher>(
      db,
      `SELECT * FROM vouchers WHERE upper(code) = upper($1) AND active AND now() BETWEEN starts_at AND ends_at`,
      [code.trim()],
    );
    if (!voucher) return { voucher: null, discount: 0, message: "Kode voucher tidak ditemukan atau sudah berakhir" };
    if (voucher.quota !== null && voucher.used >= voucher.quota) return { voucher: null, discount: 0, message: "Kuota voucher sudah habis" };
    const usage = await one<{ n: number }>(db, `SELECT count(*)::int AS n FROM voucher_usages WHERE voucher_id = $1 AND user_id = $2`, [voucher.id, userId]);
    if (usage!.n >= voucher.per_user_limit) return { voucher: null, discount: 0, message: "Kamu sudah memakai voucher ini" };
    if (subtotal < voucher.min_spend) {
      return { voucher: null, discount: 0, message: `Minimal belanja Rp${voucher.min_spend.toLocaleString("id-ID")} untuk voucher ini` };
    }
    return { voucher, discount: voucherDiscount(voucher, subtotal), message: null };
  }

  /** Builds the full checkout summary from the selected cart items: groups, shipping options, voucher and totals. */
  async quote(user: AuthUser, input: CheckoutInput, db: Queryable = this.db) {
    const cart = await this.selectedCart(db, user.id);
    if (!cart.length) throw new BadRequestException("Pilih minimal satu produk di keranjang");
    const address = await this.address(db, user.id, input.addressId);

    const groups = new Map<string, { store: Line; items: { line: Line; quantity: number; price: number; flash: boolean }[] }>();
    for (const { line, quantity } of cart) {
      const problem = unavailableReason(line, quantity, user.id);
      if (problem) throw new ConflictException(`${line.productName} (${line.variantName}): ${problem}. Perbarui keranjangmu.`);
      const { price, flash } = effectivePrice(line, quantity);
      const group = groups.get(line.storeId) ?? { store: line, items: [] };
      group.items.push({ line, quantity, price, flash });
      groups.set(line.storeId, group);
    }

    const summary = [...groups.values()].map(({ store, items }) => {
      const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const weight = items.reduce((sum, item) => sum + item.line.weightGrams * item.quantity, 0);
      const options: ShippingService[] = address
        ? quoteShipping({ province: store.storeProvince, city: store.storeCity }, { province: address.province, city: address.city }, weight)
        : [];
      const chosen = options.find((o) => o.code === input.shipping?.[store.storeId]) ?? options.find((o) => o.code === "REGULER") ?? null;
      return {
        store: { id: store.storeId, name: store.storeName, slug: store.storeSlug, city: store.storeCity },
        items: items.map(({ line, quantity, price, flash }) => ({
          variantId: line.variantId,
          productName: line.productName,
          productSlug: line.productSlug,
          variantName: line.variantName,
          categorySlug: line.categorySlug,
          image: line.image,
          quantity,
          price,
          originalPrice: line.originalPrice,
          flash,
        })),
        subtotal,
        weightGrams: weight,
        shippingOptions: options,
        shipping: chosen,
        note: input.notes?.[store.storeId]?.slice(0, 300) ?? "",
      };
    });

    const subtotal = summary.reduce((sum, g) => sum + g.subtotal, 0);
    const shippingTotal = summary.reduce((sum, g) => sum + (g.shipping?.cost ?? 0), 0);
    const voucher = await this.voucher(db, user.id, input.voucherCode, subtotal);
    return {
      address: address
        ? { id: address.id, label: address.label, recipient: address.recipient, phone: address.phone, province: address.province, city: address.city, district: address.district, postalCode: address.postal_code, street: address.street }
        : null,
      groups: summary,
      voucher: voucher.voucher
        ? { code: voucher.voucher.code, description: voucher.voucher.description, discount: voucher.discount }
        : input.voucherCode
          ? { code: input.voucherCode, error: voucher.message }
          : null,
      subtotal,
      shippingTotal,
      discount: voucher.discount,
      total: subtotal + shippingTotal - voucher.discount,
      _voucher: voucher.voucher,
    };
  }

  /**
   * Places the order in one transaction. Stock and flash-sale quota are taken with conditional
   * UPDATEs ("... WHERE stock >= qty"), so two buyers racing for the last item can never both win.
   */
  async place(user: AuthUser, input: CheckoutInput & { addressId: string }) {
    const paymentId = await this.db.transaction(async (tx) => {
      const quote = await this.quote(user, input, tx);
      if (!quote.address) throw new BadRequestException("Tambahkan alamat pengiriman dulu");
      if (input.voucherCode && !quote._voucher) throw new BadRequestException((quote.voucher as { error?: string })?.error ?? "Voucher tidak berlaku");

      const voucher = quote._voucher;
      if (voucher) {
        const claimed = await many(tx, `UPDATE vouchers SET used = used + 1 WHERE id = $1 AND (quota IS NULL OR used < quota) RETURNING id`, [voucher.id]);
        if (!claimed.length) throw new ConflictException("Kuota voucher baru saja habis");
      }

      const code = paymentCode();
      const payment = await one<{ id: string }>(
        tx,
        `INSERT INTO payments (code, user_id, gateway, subtotal, shipping_total, discount, total, voucher_id, expires_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, now() + ($9::int * interval '1 minute')) RETURNING id`,
        [code, user.id, gatewayName(), quote.subtotal, quote.shippingTotal, quote.discount, quote.total, voucher?.id ?? null, PAYMENT_EXPIRY_MINUTES],
      );
      if (voucher) await tx.query(`INSERT INTO voucher_usages (voucher_id, user_id, payment_id) VALUES ($1, $2, $3)`, [voucher.id, user.id, payment!.id]);

      const discounts = allocate(quote.discount, quote.groups.map((g) => g.subtotal));
      const addressSnapshot = JSON.stringify(quote.address);
      for (const [index, group] of quote.groups.entries()) {
        if (!group.shipping) throw new BadRequestException(`Pilih kurir untuk ${group.store.name}`);
        const order = await one<{ id: string }>(
          tx,
          `INSERT INTO orders (code, payment_id, buyer_id, store_id, subtotal, shipping_cost, discount, total, courier_service, courier_label, address, note)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12) RETURNING id`,
          [
            orderCode(group.store.slug),
            payment!.id,
            user.id,
            group.store.id,
            group.subtotal,
            group.shipping.cost,
            discounts[index],
            group.subtotal + group.shipping.cost - discounts[index],
            group.shipping.code,
            `${group.shipping.label} (${group.shipping.etd})`,
            addressSnapshot,
            group.note || null,
          ],
        );
        for (const item of group.items) {
          const taken = await many(tx, `UPDATE product_variants SET stock = stock - $2 WHERE id = $1 AND stock >= $2 RETURNING id`, [item.variantId, item.quantity]);
          if (!taken.length) throw new ConflictException(`Stok ${item.productName} (${item.variantName}) baru saja habis`);
          let flashItemId: string | null = null;
          if (item.flash) {
            const slot = await one<{ id: string }>(
              tx,
              `UPDATE flash_sale_items fi SET sold = sold + $2
               FROM flash_sales f
               WHERE fi.flash_sale_id = f.id AND fi.variant_id = $1 AND now() BETWEEN f.starts_at AND f.ends_at
                 AND fi.sale_price = $3 AND fi.sold + $2 <= fi.quota
               RETURNING fi.id`,
              [item.variantId, item.quantity, item.price],
            );
            if (!slot) throw new ConflictException(`Kuota flash sale ${item.productName} baru saja habis; harga kembali normal. Periksa ulang pesananmu.`);
            flashItemId = slot.id;
          }
          await tx.query(
            `INSERT INTO order_items (order_id, product_id, variant_id, flash_sale_item_id, product_name, variant_name, image_url, price, original_price, quantity)
             SELECT $1, v.product_id, v.id, $3, $4, $5, $6, $7, $8, $9 FROM product_variants v WHERE v.id = $2`,
            [order!.id, item.variantId, flashItemId, item.productName, item.variantName, item.image, item.price, item.originalPrice, item.quantity],
          );
        }
        await addEvent(tx, order!.id, "AWAITING_PAYMENT", "Pesanan dibuat, menunggu pembayaran");
      }

      const bought = quote.groups.flatMap((g) => g.items.map((i) => i.variantId));
      await tx.query(`DELETE FROM cart_items WHERE user_id = $1 AND variant_id = ANY($2::uuid[])`, [user.id, `{${bought.join(",")}}`]);
      return payment!.id;
    });
    return { paymentId };
  }

  /** "Beli sekarang": put one variant in the cart as the only selected item, then go to checkout. */
  async buyNow(user: AuthUser, variantId: string, quantity: number) {
    const line = (await loadLines(this.db, [variantId])).get(variantId);
    if (!line) throw new NotFoundException("Produk tidak ditemukan");
    const problem = unavailableReason(line, quantity, user.id);
    if (problem) throw new BadRequestException(problem);
    await this.db.transaction(async (tx) => {
      await tx.query(`UPDATE cart_items SET selected = false WHERE user_id = $1`, [user.id]);
      await tx.query(
        `INSERT INTO cart_items (user_id, variant_id, quantity, selected) VALUES ($1, $2, $3, true)
         ON CONFLICT (user_id, variant_id) DO UPDATE SET quantity = EXCLUDED.quantity, selected = true`,
        [user.id, variantId, quantity],
      );
    });
    return { ok: true };
  }
}
