import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { DataSource } from "typeorm";
import { many, one, type Queryable } from "../../common/sql";
import type { AuthUser } from "../auth/auth.types";
import { addEvent, refreshRating } from "./order-flow";

export const STATUS_FILTER: Record<string, string[]> = {
  "belum-bayar": ["AWAITING_PAYMENT"],
  diproses: ["PAID", "PROCESSING"],
  dikirim: ["SHIPPED"],
  selesai: ["COMPLETED"],
  dibatalkan: ["CANCELLED"],
};

/** Order cards with their items, used by both the buyer and the seller order lists. */
export function orderListSql(where: string) {
  return `SELECT o.id, o.code, o.status, o.total, o.subtotal, o.shipping_cost AS "shippingCost", o.created_at AS "createdAt",
                 o.courier_label AS "courier", o.tracking_number AS "trackingNumber", o.payment_id AS "paymentId",
                 p.status AS "paymentStatus", p.expires_at AS "paymentExpiresAt",
                 s.name AS "storeName", s.slug AS "storeSlug", u.name AS "buyerName",
                 (SELECT json_agg(json_build_object('id', oi.id, 'productName', oi.product_name, 'variantName', oi.variant_name,
                    'image', oi.image_url, 'price', oi.price, 'quantity', oi.quantity) ORDER BY oi.product_name)
                  FROM order_items oi WHERE oi.order_id = o.id) AS items
          FROM orders o JOIN stores s ON s.id = o.store_id JOIN payments p ON p.id = o.payment_id JOIN users u ON u.id = o.buyer_id
          WHERE ${where}
          ORDER BY o.created_at DESC LIMIT 100`;
}

export async function orderDetail(db: Queryable, where: string, params: unknown[]) {
  const order = await one<Record<string, unknown> & { id: string }>(
    db,
    `SELECT o.id, o.code, o.status, o.subtotal, o.shipping_cost AS "shippingCost", o.discount, o.total,
            o.courier_service AS "courierService", o.courier_label AS "courier", o.tracking_number AS "trackingNumber",
            o.address, o.note, o.cancel_reason AS "cancelReason",
            o.created_at AS "createdAt", o.paid_at AS "paidAt", o.shipped_at AS "shippedAt", o.completed_at AS "completedAt", o.cancelled_at AS "cancelledAt",
            o.payment_id AS "paymentId", p.status AS "paymentStatus", p.method AS "paymentMethod", p.expires_at AS "paymentExpiresAt",
            json_build_object('name', s.name, 'slug', s.slug, 'city', s.city) AS store,
            json_build_object('name', u.name, 'email', u.email, 'phone', u.phone) AS buyer
     FROM orders o JOIN stores s ON s.id = o.store_id JOIN payments p ON p.id = o.payment_id JOIN users u ON u.id = o.buyer_id
     WHERE ${where}`,
    params,
  );
  if (!order) throw new NotFoundException("Pesanan tidak ditemukan");
  const [items, events] = await Promise.all([
    many(
      db,
      `SELECT oi.id, oi.product_name AS "productName", oi.variant_name AS "variantName", oi.image_url AS image,
              oi.price, oi.original_price AS "originalPrice", oi.quantity, (oi.flash_sale_item_id IS NOT NULL) AS flash,
              pr.slug AS "productSlug", c.slug AS "categorySlug",
              CASE WHEN r.id IS NULL THEN NULL ELSE json_build_object('rating', r.rating, 'body', r.body, 'sellerReply', r.seller_reply) END AS review
       FROM order_items oi
       LEFT JOIN products pr ON pr.id = oi.product_id
       LEFT JOIN categories c ON c.id = pr.category_id
       LEFT JOIN reviews r ON r.order_item_id = oi.id
       WHERE oi.order_id = $1 ORDER BY oi.product_name`,
      [order.id],
    ),
    many(db, `SELECT status, note, created_at AS "createdAt" FROM order_events WHERE order_id = $1 ORDER BY id`, [order.id]),
  ]);
  return { ...order, items, events };
}

@Injectable()
export class OrdersService {
  constructor(private readonly db: DataSource) {}

  async list(user: AuthUser, status?: string) {
    const statuses = status ? STATUS_FILTER[status] : null;
    const counts = await many<{ status: string; n: number }>(
      this.db,
      `SELECT status, count(*)::int AS n FROM orders WHERE buyer_id = $1 GROUP BY status`,
      [user.id],
    );
    const orders = await many(
      this.db,
      orderListSql(`o.buyer_id = $1 ${statuses ? `AND o.status = ANY($2::order_status[])` : ""}`),
      statuses ? [user.id, `{${statuses.join(",")}}`] : [user.id],
    );
    return { orders, counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) };
  }

  detail(user: AuthUser, id: string) {
    return orderDetail(this.db, `o.id = $1 AND o.buyer_id = $2`, [id, user.id]);
  }

  /** Buyer confirms the package arrived. */
  async complete(user: AuthUser, id: string) {
    await this.db.transaction(async (tx) => {
      const done = await many(
        tx,
        `UPDATE orders SET status = 'COMPLETED', completed_at = now() WHERE id = $1 AND buyer_id = $2 AND status = 'SHIPPED' RETURNING id`,
        [id, user.id],
      );
      if (!done.length) throw new BadRequestException("Pesanan belum dikirim atau sudah selesai");
      await addEvent(tx, id, "COMPLETED", "Pembeli mengonfirmasi pesanan diterima");
    });
    return this.detail(user, id);
  }

  async review(user: AuthUser, orderId: string, itemId: string, rating: number, body?: string) {
    await this.db.transaction(async (tx) => {
      const item = await one<{ product_id: string | null }>(
        tx,
        `SELECT oi.product_id FROM order_items oi JOIN orders o ON o.id = oi.order_id
         WHERE oi.id = $1 AND o.id = $2 AND o.buyer_id = $3 AND o.status = 'COMPLETED'`,
        [itemId, orderId, user.id],
      );
      if (!item) throw new BadRequestException("Ulasan bisa diberikan setelah pesanan selesai");
      if (!item.product_id) throw new BadRequestException("Produk ini sudah dihapus penjual");
      const inserted = await many(
        tx,
        `INSERT INTO reviews (order_item_id, product_id, user_id, rating, body) VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (order_item_id) DO NOTHING RETURNING id`,
        [itemId, item.product_id, user.id, rating, body?.trim() || null],
      );
      if (!inserted.length) throw new BadRequestException("Produk ini sudah kamu ulas");
      await refreshRating(tx, item.product_id);
    });
    return this.detail(user, orderId);
  }
}
