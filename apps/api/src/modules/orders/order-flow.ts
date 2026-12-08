import { many, type Queryable } from "../../common/sql";
import type { OrderStatus } from "../../database/entities";

/**
 * State changes shared by checkout, payments, sellers, buyers and the background sweeper.
 * Every function expects to run inside a transaction and uses conditional UPDATEs, so running the
 * same transition twice (e.g. a webhook delivered twice) has no extra effect.
 */

export async function addEvent(db: Queryable, orderId: string, status: OrderStatus | `${OrderStatus}`, note: string | null = null) {
  await db.query(`INSERT INTO order_events (order_id, status, note) VALUES ($1, $2, $3)`, [orderId, status, note]);
}

/** Puts stock and flash-sale quota back for the items of these orders. */
export async function releaseItems(db: Queryable, orderIds: string[]) {
  if (!orderIds.length) return;
  const items = await many<{ variant_id: string | null; flash_sale_item_id: string | null; quantity: number }>(
    db,
    `SELECT variant_id, flash_sale_item_id, quantity FROM order_items WHERE order_id = ANY($1::uuid[])`,
    [`{${orderIds.join(",")}}`],
  );
  for (const item of items) {
    if (item.variant_id) await db.query(`UPDATE product_variants SET stock = stock + $2 WHERE id = $1`, [item.variant_id, item.quantity]);
    if (item.flash_sale_item_id) {
      await db.query(`UPDATE flash_sale_items SET sold = greatest(sold - $2, 0) WHERE id = $1`, [item.flash_sale_item_id, item.quantity]);
    }
  }
}

/** PENDING → PAID. Returns false if the payment was not pending (already handled). */
export async function markPaid(db: Queryable, paymentId: string, method: string | null, payload: unknown): Promise<boolean> {
  const updated = await many<{ id: string }>(
    db,
    `UPDATE payments SET status = 'PAID', paid_at = now(), method = coalesce($2, method), gateway_payload = $3::jsonb
     WHERE id = $1 AND status = 'PENDING' RETURNING id`,
    [paymentId, method, JSON.stringify(payload ?? null)],
  );
  if (!updated.length) return false;
  const orders = await many<{ id: string }>(
    db,
    `UPDATE orders SET status = 'PAID', paid_at = now() WHERE payment_id = $1 AND status = 'AWAITING_PAYMENT' RETURNING id`,
    [paymentId],
  );
  for (const order of orders) await addEvent(db, order.id, "PAID", method ? `Dibayar via ${method}` : "Pembayaran diterima");
  await db.query(
    `UPDATE products p SET sold_count = p.sold_count + x.qty
     FROM (SELECT oi.product_id, sum(oi.quantity)::int AS qty FROM order_items oi JOIN orders o ON o.id = oi.order_id
           WHERE o.payment_id = $1 AND oi.product_id IS NOT NULL GROUP BY oi.product_id) x
     WHERE p.id = x.product_id`,
    [paymentId],
  );
  return true;
}

const FAIL_REASON = {
  EXPIRED: "Batas waktu pembayaran habis",
  FAILED: "Pembayaran gagal atau ditolak",
  CANCELLED: "Pembayaran dibatalkan",
} as const;

/** PENDING → EXPIRED/FAILED/CANCELLED: cancels the orders and gives stock, flash quota and voucher back. */
export async function failPayment(db: Queryable, paymentId: string, status: keyof typeof FAIL_REASON, payload?: unknown): Promise<boolean> {
  const updated = await many<{ id: string; voucher_id: string | null }>(
    db,
    `UPDATE payments SET status = $2, gateway_payload = coalesce($3::jsonb, gateway_payload)
     WHERE id = $1 AND status = 'PENDING' RETURNING id, voucher_id`,
    [paymentId, status, payload === undefined ? null : JSON.stringify(payload)],
  );
  if (!updated.length) return false;
  const orders = await many<{ id: string }>(
    db,
    `UPDATE orders SET status = 'CANCELLED', cancelled_at = now(), cancel_reason = $2
     WHERE payment_id = $1 AND status = 'AWAITING_PAYMENT' RETURNING id`,
    [paymentId, FAIL_REASON[status]],
  );
  for (const order of orders) await addEvent(db, order.id, "CANCELLED", FAIL_REASON[status]);
  await releaseItems(db, orders.map((o) => o.id));
  if (updated[0].voucher_id) {
    await db.query(`UPDATE vouchers SET used = greatest(used - 1, 0) WHERE id = $1`, [updated[0].voucher_id]);
    await db.query(`DELETE FROM voucher_usages WHERE payment_id = $1`, [paymentId]);
  }
  return true;
}

/** Seller cancels a paid order (e.g. out of stock): stock is restored and the buyer is refunded. */
export async function cancelPaidOrder(db: Queryable, orderId: string, reason: string): Promise<boolean> {
  const updated = await many<{ id: string }>(
    db,
    `UPDATE orders SET status = 'CANCELLED', cancelled_at = now(), cancel_reason = $2
     WHERE id = $1 AND status IN ('PAID', 'PROCESSING') RETURNING id`,
    [orderId, reason],
  );
  if (!updated.length) return false;
  await addEvent(db, orderId, "CANCELLED", `Dibatalkan penjual: ${reason}. Dana dikembalikan ke pembeli.`);
  await releaseItems(db, [orderId]);
  await db.query(
    `UPDATE products p SET sold_count = greatest(p.sold_count - x.qty, 0)
     FROM (SELECT product_id, sum(quantity)::int AS qty FROM order_items WHERE order_id = $1 AND product_id IS NOT NULL GROUP BY product_id) x
     WHERE p.id = x.product_id`,
    [orderId],
  );
  return true;
}

/** Recomputes a product's average rating after a review. */
export async function refreshRating(db: Queryable, productId: string) {
  await db.query(
    `UPDATE products SET
       rating_avg = coalesce((SELECT round(avg(rating)::numeric, 2) FROM reviews WHERE product_id = $1), 0),
       rating_count = (SELECT count(*) FROM reviews WHERE product_id = $1)
     WHERE id = $1`,
    [productId],
  );
}
