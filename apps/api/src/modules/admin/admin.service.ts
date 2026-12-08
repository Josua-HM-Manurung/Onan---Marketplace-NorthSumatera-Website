import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { DataSource } from "typeorm";
import { many, one } from "../../common/sql";

export type VoucherInput = {
  code: string;
  description: string;
  type: "PERCENT" | "FIXED";
  value: number;
  maxDiscount?: number;
  minSpend: number;
  quota?: number;
  perUserLimit: number;
  startsAt: string;
  endsAt: string;
};

export type FlashSaleInput = { name: string; startsAt: string; endsAt: string; items: { variantId: string; salePrice: number; quota: number }[] };

const PAID = `('PAID','PROCESSING','SHIPPED','COMPLETED')`;

@Injectable()
export class AdminService {
  constructor(private readonly db: DataSource) {}

  async overview() {
    const [totals, daily, topStores] = await Promise.all([
      one(
        this.db,
        `SELECT (SELECT coalesce(sum(total), 0)::bigint FROM orders WHERE status IN ${PAID} AND paid_at > now() - interval '30 days')::float AS "gmv30d",
                (SELECT count(*)::int FROM orders WHERE status IN ${PAID} AND paid_at > now() - interval '30 days') AS "orders30d",
                (SELECT count(*)::int FROM users) AS users,
                (SELECT count(*)::int FROM stores WHERE status = 'ACTIVE') AS stores,
                (SELECT count(*)::int FROM products WHERE status = 'ACTIVE') AS products,
                (SELECT count(*)::int FROM payments WHERE status = 'PENDING') AS "pendingPayments"`,
      ),
      many(
        this.db,
        `SELECT to_char(d::date, 'YYYY-MM-DD') AS day, coalesce(sum(o.total), 0)::int AS gmv, count(o.id)::int AS orders
         FROM generate_series((now() AT TIME ZONE 'Asia/Jakarta')::date - 29, (now() AT TIME ZONE 'Asia/Jakarta')::date, interval '1 day') d
         LEFT JOIN orders o ON o.status IN ${PAID} AND (o.paid_at AT TIME ZONE 'Asia/Jakarta')::date = d::date
         GROUP BY d ORDER BY d`,
      ),
      many(
        this.db,
        `SELECT s.name, s.slug, coalesce(sum(o.total), 0)::int AS gmv, count(o.id)::int AS orders
         FROM stores s LEFT JOIN orders o ON o.store_id = s.id AND o.status IN ${PAID} AND o.paid_at > now() - interval '30 days'
         GROUP BY s.id ORDER BY gmv DESC LIMIT 5`,
      ),
    ]);
    return { totals, daily, topStores };
  }

  stores() {
    return many(
      this.db,
      `SELECT s.id, s.name, s.slug, s.city, s.province, s.status, s.created_at AS "createdAt", u.name AS "ownerName", u.email AS "ownerEmail",
              (SELECT count(*)::int FROM products p WHERE p.store_id = s.id AND p.status = 'ACTIVE') AS "productCount",
              (SELECT count(*)::int FROM orders o WHERE o.store_id = s.id AND o.status IN ${PAID}) AS "orderCount"
       FROM stores s JOIN users u ON u.id = s.owner_id ORDER BY s.created_at DESC`,
    );
  }

  async setStoreStatus(id: string, status: "ACTIVE" | "SUSPENDED") {
    const done = await many(this.db, `UPDATE stores SET status = $2 WHERE id = $1 RETURNING id`, [id, status]);
    if (!done.length) throw new NotFoundException("Toko tidak ditemukan");
    return this.stores();
  }

  products(q?: string) {
    return many(
      this.db,
      `SELECT p.id, p.name, p.slug, p.status, p.min_price AS price, p.block_reason AS "blockReason", s.name AS "storeName",
              (SELECT url FROM product_images i WHERE i.product_id = p.id ORDER BY position LIMIT 1) AS image, c.slug AS "categorySlug"
       FROM products p JOIN stores s ON s.id = p.store_id JOIN categories c ON c.id = p.category_id
       WHERE p.status <> 'ARCHIVED' ${q ? `AND (p.name ILIKE $1 OR s.name ILIKE $1)` : ""}
       ORDER BY (p.status = 'BLOCKED') DESC, p.created_at DESC LIMIT 200`,
      q ? [`%${q.replace(/[%_]/g, "")}%`] : [],
    );
  }

  async blockProduct(id: string, reason: string | null) {
    const done = await many(
      this.db,
      reason
        ? `UPDATE products SET status = 'BLOCKED', block_reason = $2 WHERE id = $1 RETURNING id`
        : `UPDATE products SET status = 'ACTIVE', block_reason = NULL WHERE id = $1 AND status = 'BLOCKED' RETURNING id`,
      reason ? [id, reason] : [id],
    );
    if (!done.length) throw new NotFoundException("Produk tidak ditemukan");
    return { ok: true };
  }

  vouchers() {
    return many(
      this.db,
      `SELECT id, code, description, type, value, max_discount AS "maxDiscount", min_spend AS "minSpend", quota, used,
              per_user_limit AS "perUserLimit", starts_at AS "startsAt", ends_at AS "endsAt", active
       FROM vouchers ORDER BY created_at DESC`,
    );
  }

  async createVoucher(input: VoucherInput) {
    if (new Date(input.endsAt) <= new Date(input.startsAt)) throw new BadRequestException("Tanggal berakhir harus setelah tanggal mulai");
    if (input.type === "PERCENT" && input.value > 100) throw new BadRequestException("Diskon persen maksimal 100");
    try {
      await this.db.query(
        `INSERT INTO vouchers (code, description, type, value, max_discount, min_spend, quota, per_user_limit, starts_at, ends_at)
         VALUES (upper($1), $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [input.code.trim(), input.description.trim(), input.type, input.value, input.maxDiscount ?? null, input.minSpend, input.quota ?? null, input.perUserLimit, input.startsAt, input.endsAt],
      );
    } catch (error) {
      if ((error as { code?: string }).code === "23505") throw new BadRequestException("Kode voucher sudah dipakai");
      throw error;
    }
    return this.vouchers();
  }

  async toggleVoucher(id: string, active: boolean) {
    await this.db.query(`UPDATE vouchers SET active = $2 WHERE id = $1`, [id, active]);
    return this.vouchers();
  }

  flashSales() {
    return many(
      this.db,
      `SELECT f.id, f.name, f.starts_at AS "startsAt", f.ends_at AS "endsAt",
              CASE WHEN now() < f.starts_at THEN 'upcoming' WHEN now() > f.ends_at THEN 'ended' ELSE 'live' END AS state,
              (SELECT json_agg(json_build_object('productName', p.name, 'variantName', v.name, 'salePrice', fi.sale_price,
                  'originalPrice', v.price, 'quota', fi.quota, 'sold', fi.sold) ORDER BY p.name)
               FROM flash_sale_items fi JOIN product_variants v ON v.id = fi.variant_id JOIN products p ON p.id = v.product_id
               WHERE fi.flash_sale_id = f.id) AS items
       FROM flash_sales f ORDER BY f.starts_at DESC`,
    );
  }

  async createFlashSale(input: FlashSaleInput) {
    if (new Date(input.endsAt) <= new Date(input.startsAt)) throw new BadRequestException("Waktu berakhir harus setelah waktu mulai");
    await this.db.transaction(async (tx) => {
      const sale = await one<{ id: string }>(tx, `INSERT INTO flash_sales (name, starts_at, ends_at) VALUES ($1, $2, $3) RETURNING id`, [
        input.name.trim(),
        input.startsAt,
        input.endsAt,
      ]);
      for (const item of input.items) {
        const variant = await one<{ price: number }>(tx, `SELECT price FROM product_variants WHERE id = $1 AND active`, [item.variantId]);
        if (!variant) throw new BadRequestException("Varian produk tidak ditemukan");
        if (item.salePrice >= variant.price) throw new BadRequestException("Harga flash sale harus lebih murah dari harga normal");
        await tx.query(`INSERT INTO flash_sale_items (flash_sale_id, variant_id, sale_price, quota) VALUES ($1, $2, $3, $4)`, [
          sale!.id,
          item.variantId,
          item.salePrice,
          item.quota,
        ]);
      }
    });
    return this.flashSales();
  }

  async deleteFlashSale(id: string) {
    const used = await one(this.db, `SELECT 1 FROM flash_sale_items WHERE flash_sale_id = $1 AND sold > 0`, [id]);
    if (used) {
      // Keep history of sold items; just end the sale now.
      await this.db.query(`UPDATE flash_sales SET ends_at = greatest(starts_at + interval '1 second', now()) WHERE id = $1`, [id]);
    } else {
      await this.db.query(`DELETE FROM flash_sales WHERE id = $1`, [id]);
    }
    return this.flashSales();
  }

  /** Variant picker for building a flash sale. */
  variants(q: string) {
    return many(
      this.db,
      `SELECT v.id, v.name AS "variantName", v.price, v.stock, p.name AS "productName", s.name AS "storeName"
       FROM product_variants v JOIN products p ON p.id = v.product_id JOIN stores s ON s.id = p.store_id
       WHERE v.active AND p.status = 'ACTIVE' AND (p.name ILIKE $1 OR s.name ILIKE $1)
       ORDER BY p.sold_count DESC LIMIT 20`,
      [`%${q.replace(/[%_]/g, "")}%`],
    );
  }
}
