import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { DataSource } from "typeorm";
import { slugify, slugWithSuffix } from "../../common/slug";
import { deleteFile, saveFile } from "../../common/storage";
import { many, one, type Queryable } from "../../common/sql";
import { AccessService, type OwnStore } from "../auth/access.service";
import type { AuthUser } from "../auth/auth.types";
import { addEvent, cancelPaidOrder } from "../orders/order-flow";
import { orderDetail, orderListSql } from "../orders/orders.service";

export type StoreInput = { name: string; tagline?: string; description?: string; province: string; city: string };
export type VariantInput = { id?: string; name: string; sku?: string; price: number; stock: number };
export type ProductInput = {
  name: string;
  categorySlug: string;
  description: string;
  weightGrams: number;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  variants: VariantInput[];
};

const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_IMAGES = 6;

/** Checks the file's first bytes so a renamed file can't pose as an image. */
export function imageKind(data: Buffer): "jpg" | "png" | "webp" | null {
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return "jpg";
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (data.subarray(0, 4).toString("latin1") === "RIFF" && data.subarray(8, 12).toString("latin1") === "WEBP") return "webp";
  return null;
}

@Injectable()
export class SellerService {
  constructor(
    private readonly db: DataSource,
    private readonly access: AccessService,
  ) {}

  // ---------- Store ----------

  async openStore(user: AuthUser, input: StoreInput) {
    if (await one(this.db, `SELECT 1 FROM stores WHERE owner_id = $1`, [user.id])) throw new ConflictException("Kamu sudah punya toko");
    let slug = slugify(input.name) || "toko";
    if (await one(this.db, `SELECT 1 FROM stores WHERE slug = $1`, [slug])) slug = slugWithSuffix(input.name);
    await this.db.query(
      `INSERT INTO stores (owner_id, name, slug, tagline, description, province, city) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [user.id, input.name.trim(), slug, input.tagline?.trim() || null, input.description?.trim() || null, input.province, input.city.trim()],
    );
    return this.store(user);
  }

  async store(user: AuthUser) {
    const store = await this.access.store(user, { allowSuspended: true });
    return one(
      this.db,
      `SELECT id, name, slug, tagline, description, province, city, status, created_at AS "createdAt" FROM stores WHERE id = $1`,
      [store.id],
    );
  }

  async updateStore(user: AuthUser, input: Partial<StoreInput>) {
    const store = await this.access.store(user, { allowSuspended: true });
    await this.db.query(
      `UPDATE stores SET name = coalesce($2, name), tagline = coalesce($3, tagline), description = coalesce($4, description),
         province = coalesce($5, province), city = coalesce($6, city) WHERE id = $1`,
      [store.id, input.name?.trim() || null, input.tagline?.trim() ?? null, input.description?.trim() ?? null, input.province ?? null, input.city?.trim() || null],
    );
    return this.store(user);
  }

  // ---------- Dashboard ----------

  async dashboard(user: AuthUser) {
    const store = await this.access.store(user, { allowSuspended: true });
    const [totals, daily, statusCounts, topProducts, lowStock, recentReviews] = await Promise.all([
      one(
        this.db,
        `SELECT coalesce(sum(subtotal - discount) FILTER (WHERE status IN ('PAID','PROCESSING','SHIPPED','COMPLETED') AND paid_at > now() - interval '30 days'), 0)::int AS "revenue30d",
                count(*) FILTER (WHERE status IN ('PAID','PROCESSING','SHIPPED','COMPLETED') AND paid_at > now() - interval '30 days')::int AS "orders30d",
                count(*) FILTER (WHERE status = 'PAID')::int AS "toProcess",
                count(*) FILTER (WHERE status = 'PROCESSING')::int AS "toShip",
                (SELECT count(*)::int FROM products WHERE store_id = $1 AND status = 'ACTIVE') AS "activeProducts",
                (SELECT coalesce(round(sum(rating_avg * rating_count) / nullif(sum(rating_count), 0), 1), 0)::float FROM products WHERE store_id = $1) AS rating
         FROM orders WHERE store_id = $1`,
        [store.id],
      ),
      many(
        this.db,
        `SELECT to_char(d::date, 'YYYY-MM-DD') AS day,
                coalesce(sum(o.subtotal - o.discount), 0)::int AS revenue, count(o.id)::int AS orders
         FROM generate_series((now() AT TIME ZONE 'Asia/Jakarta')::date - 29, (now() AT TIME ZONE 'Asia/Jakarta')::date, interval '1 day') d
         LEFT JOIN orders o ON o.store_id = $1 AND o.status IN ('PAID','PROCESSING','SHIPPED','COMPLETED')
           AND (o.paid_at AT TIME ZONE 'Asia/Jakarta')::date = d::date
         GROUP BY d ORDER BY d`,
        [store.id],
      ),
      many(this.db, `SELECT status, count(*)::int AS count FROM orders WHERE store_id = $1 GROUP BY status`, [store.id]),
      many(
        this.db,
        `SELECT oi.product_name AS name, sum(oi.quantity)::int AS quantity, sum(oi.price * oi.quantity)::int AS revenue
         FROM order_items oi JOIN orders o ON o.id = oi.order_id
         WHERE o.store_id = $1 AND o.status IN ('PAID','PROCESSING','SHIPPED','COMPLETED') AND o.paid_at > now() - interval '30 days'
         GROUP BY oi.product_name ORDER BY quantity DESC LIMIT 5`,
        [store.id],
      ),
      many(
        this.db,
        `SELECT p.id AS "productId", p.name AS "productName", v.name AS "variantName", v.stock
         FROM product_variants v JOIN products p ON p.id = v.product_id
         WHERE p.store_id = $1 AND p.status = 'ACTIVE' AND v.active AND v.stock <= 5 ORDER BY v.stock, p.name LIMIT 8`,
        [store.id],
      ),
      many(
        this.db,
        `SELECT r.id, r.rating, r.body, r.created_at AS "createdAt", p.name AS "productName", (r.seller_reply IS NOT NULL) AS replied
         FROM reviews r JOIN products p ON p.id = r.product_id WHERE p.store_id = $1 ORDER BY r.created_at DESC LIMIT 5`,
        [store.id],
      ),
    ]);
    return { store, totals, daily, statusCounts, topProducts, lowStock, recentReviews };
  }

  // ---------- Products ----------

  products(user: AuthUser, status?: string) {
    return this.access.store(user, { allowSuspended: true }).then((store) =>
      many(
        this.db,
        `SELECT p.id, p.name, p.slug, p.status, p.min_price AS price, p.sold_count AS "soldCount", p.rating_avg::float AS rating,
                p.block_reason AS "blockReason", c.name AS "categoryName", c.slug AS "categorySlug", p.updated_at AS "updatedAt",
                (SELECT url FROM product_images i WHERE i.product_id = p.id ORDER BY position LIMIT 1) AS image,
                (SELECT coalesce(sum(stock), 0)::int FROM product_variants v WHERE v.product_id = p.id AND v.active) AS stock,
                (SELECT count(*)::int FROM product_variants v WHERE v.product_id = p.id AND v.active) AS "variantCount"
         FROM products p JOIN categories c ON c.id = p.category_id
         WHERE p.store_id = $1 ${status ? `AND p.status = $2` : `AND p.status <> 'ARCHIVED'`}
         ORDER BY p.updated_at DESC`,
        status ? [store.id, status] : [store.id],
      ),
    );
  }

  private async ownProduct(db: Queryable, store: OwnStore, productId: string) {
    const product = await one<{ id: string; status: string }>(db, `SELECT id, status FROM products WHERE id = $1 AND store_id = $2`, [productId, store.id]);
    if (!product) throw new NotFoundException("Produk tidak ditemukan");
    return product;
  }

  async product(user: AuthUser, productId: string) {
    const store = await this.access.store(user, { allowSuspended: true });
    await this.ownProduct(this.db, store, productId);
    return one(
      this.db,
      `SELECT p.id, p.name, p.slug, p.description, p.weight_grams AS "weightGrams", p.status, p.block_reason AS "blockReason",
              c.slug AS "categorySlug",
              (SELECT json_agg(json_build_object('id', v.id, 'name', v.name, 'sku', v.sku, 'price', v.price, 'stock', v.stock) ORDER BY v.position)
                 FROM product_variants v WHERE v.product_id = p.id AND v.active) AS variants,
              (SELECT coalesce(json_agg(json_build_object('id', i.id, 'url', i.url, 'credit', i.credit) ORDER BY i.position), '[]')
                 FROM product_images i WHERE i.product_id = p.id) AS images
       FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = $1`,
      [productId],
    );
  }

  private validate(input: ProductInput) {
    const names = input.variants.map((v) => v.name.trim().toLowerCase());
    if (new Set(names).size !== names.length) throw new BadRequestException("Nama varian tidak boleh kembar");
  }

  private async saveVariants(tx: Queryable, productId: string, variants: VariantInput[]) {
    const existing = await many<{ id: string }>(tx, `SELECT id FROM product_variants WHERE product_id = $1 AND active`, [productId]);
    const keep = new Set(variants.filter((v) => v.id).map((v) => v.id));
    // Removed variants are deactivated, not deleted, because past orders still point to them.
    for (const row of existing) {
      if (!keep.has(row.id)) await tx.query(`UPDATE product_variants SET active = false WHERE id = $1`, [row.id]);
    }
    for (const [position, variant] of variants.entries()) {
      if (variant.id && existing.some((row) => row.id === variant.id)) {
        await tx.query(`UPDATE product_variants SET name = $2, sku = $3, price = $4, stock = $5, position = $6 WHERE id = $1`, [
          variant.id,
          variant.name.trim(),
          variant.sku?.trim() || null,
          variant.price,
          variant.stock,
          position,
        ]);
      } else {
        await tx.query(`INSERT INTO product_variants (product_id, name, sku, price, stock, position) VALUES ($1, $2, $3, $4, $5, $6)`, [
          productId,
          variant.name.trim(),
          variant.sku?.trim() || null,
          variant.price,
          variant.stock,
          position,
        ]);
      }
    }
    await tx.query(
      `UPDATE products SET min_price = (SELECT min(price) FROM product_variants WHERE product_id = $1 AND active), updated_at = now() WHERE id = $1`,
      [productId],
    );
  }

  private async categoryId(db: Queryable, slug: string) {
    const category = await one<{ id: number }>(db, `SELECT id FROM categories WHERE slug = $1`, [slug]);
    if (!category) throw new BadRequestException("Kategori tidak dikenal");
    return category.id;
  }

  async createProduct(user: AuthUser, input: ProductInput) {
    const store = await this.access.store(user);
    this.validate(input);
    const id = await this.db.transaction(async (tx) => {
      const product = await one<{ id: string }>(
        tx,
        `INSERT INTO products (store_id, category_id, name, slug, description, weight_grams, status) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [store.id, await this.categoryId(tx, input.categorySlug), input.name.trim(), slugWithSuffix(input.name), input.description.trim(), input.weightGrams, input.status],
      );
      await this.saveVariants(tx, product!.id, input.variants);
      return product!.id;
    });
    return this.product(user, id);
  }

  async updateProduct(user: AuthUser, productId: string, input: ProductInput) {
    const store = await this.access.store(user);
    this.validate(input);
    await this.db.transaction(async (tx) => {
      const product = await this.ownProduct(tx, store, productId);
      if (product.status === "BLOCKED") throw new ForbiddenException("Produk ini diturunkan admin dan tidak bisa diubah");
      await tx.query(`UPDATE products SET name = $2, category_id = $3, description = $4, weight_grams = $5, status = $6 WHERE id = $1`, [
        productId,
        input.name.trim(),
        await this.categoryId(tx, input.categorySlug),
        input.description.trim(),
        input.weightGrams,
        input.status,
      ]);
      await this.saveVariants(tx, productId, input.variants);
    });
    return this.product(user, productId);
  }

  async addImages(user: AuthUser, productId: string, files: { mimetype: string; size: number; buffer: Buffer }[]) {
    const store = await this.access.store(user);
    await this.ownProduct(this.db, store, productId);
    const count = await one<{ n: number }>(this.db, `SELECT count(*)::int AS n FROM product_images WHERE product_id = $1`, [productId]);
    if (count!.n + files.length > MAX_IMAGES) throw new BadRequestException(`Maksimal ${MAX_IMAGES} foto per produk`);
    for (const [index, file] of files.entries()) {
      const kind = imageKind(file.buffer);
      if (!kind || !IMAGE_TYPES[file.mimetype]) throw new BadRequestException("Foto harus berformat JPG, PNG, atau WEBP");
      const name = `${randomUUID()}.${kind}`;
      const path = `products/${store.id}/${name}`;
      await saveFile(path, file.buffer);
      await this.db.query(`INSERT INTO product_images (product_id, url, storage_path, position) VALUES ($1, $2, $3, $4)`, [
        productId,
        `/files/${path}`,
        path,
        count!.n + index,
      ]);
    }
    return this.product(user, productId);
  }

  async removeImage(user: AuthUser, productId: string, imageId: string) {
    const store = await this.access.store(user);
    await this.ownProduct(this.db, store, productId);
    const removed = await one<{ storage_path: string | null }>(this.db, `DELETE FROM product_images WHERE id = $1 AND product_id = $2 RETURNING storage_path`, [imageId, productId]);
    if (removed?.storage_path) await deleteFile(removed.storage_path).catch(() => undefined);
    return this.product(user, productId);
  }

  async coverImage(user: AuthUser, productId: string, imageId: string) {
    const store = await this.access.store(user);
    await this.ownProduct(this.db, store, productId);
    await this.db.query(
      `UPDATE product_images SET position = CASE WHEN id = $2 THEN -1 ELSE position END WHERE product_id = $1`,
      [productId, imageId],
    );
    await this.db.query(
      `UPDATE product_images i SET position = x.rn FROM (SELECT id, row_number() OVER (ORDER BY position) - 1 AS rn FROM product_images WHERE product_id = $1) x WHERE i.id = x.id`,
      [productId],
    );
    return this.product(user, productId);
  }

  // ---------- Orders ----------

  async orders(user: AuthUser, statuses: string[] | null) {
    const store = await this.access.store(user, { allowSuspended: true });
    const counts = await many<{ status: string; n: number }>(this.db, `SELECT status, count(*)::int AS n FROM orders WHERE store_id = $1 GROUP BY status`, [store.id]);
    const orders = await many(
      this.db,
      orderListSql(`o.store_id = $1 ${statuses ? `AND o.status = ANY($2::order_status[])` : ""}`),
      statuses ? [store.id, `{${statuses.join(",")}}`] : [store.id],
    );
    return { orders, counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) };
  }

  async order(user: AuthUser, orderId: string) {
    const store = await this.access.store(user, { allowSuspended: true });
    return orderDetail(this.db, `o.id = $1 AND o.store_id = $2`, [orderId, store.id]);
  }

  /** PAID → PROCESSING ("Pesanan diterima, sedang dikemas"). */
  async process(user: AuthUser, orderId: string) {
    const store = await this.access.store(user, { allowSuspended: true });
    await this.db.transaction(async (tx) => {
      const done = await many(tx, `UPDATE orders SET status = 'PROCESSING' WHERE id = $1 AND store_id = $2 AND status = 'PAID' RETURNING id`, [orderId, store.id]);
      if (!done.length) throw new BadRequestException("Hanya pesanan yang sudah dibayar yang bisa diproses");
      await addEvent(tx, orderId, "PROCESSING", "Penjual sedang mengemas pesanan");
    });
    return this.order(user, orderId);
  }

  /** PROCESSING → SHIPPED with a tracking number. */
  async ship(user: AuthUser, orderId: string, trackingNumber: string) {
    const store = await this.access.store(user, { allowSuspended: true });
    await this.db.transaction(async (tx) => {
      const done = await many(
        tx,
        `UPDATE orders SET status = 'SHIPPED', shipped_at = now(), tracking_number = $3
         WHERE id = $1 AND store_id = $2 AND status IN ('PAID', 'PROCESSING') RETURNING courier_label`,
        [orderId, store.id, trackingNumber.trim()],
      );
      if (!done.length) throw new BadRequestException("Pesanan ini tidak bisa dikirim");
      await addEvent(tx, orderId, "SHIPPED", `Dikirim, nomor resi ${trackingNumber.trim()}`);
    });
    return this.order(user, orderId);
  }

  async cancel(user: AuthUser, orderId: string, reason: string) {
    const store = await this.access.store(user, { allowSuspended: true });
    await this.db.transaction(async (tx) => {
      const own = await one(tx, `SELECT 1 FROM orders WHERE id = $1 AND store_id = $2`, [orderId, store.id]);
      if (!own) throw new NotFoundException("Pesanan tidak ditemukan");
      if (!(await cancelPaidOrder(tx, orderId, reason.trim()))) throw new BadRequestException("Pesanan yang sudah dikirim tidak bisa dibatalkan");
    });
    return this.order(user, orderId);
  }

  // ---------- Reviews ----------

  async reviews(user: AuthUser) {
    const store = await this.access.store(user, { allowSuspended: true });
    return many(
      this.db,
      `SELECT r.id, r.rating, r.body, r.seller_reply AS "sellerReply", r.created_at AS "createdAt",
              p.name AS "productName", p.slug AS "productSlug", u.name AS "buyerName", oi.variant_name AS "variantName"
       FROM reviews r JOIN products p ON p.id = r.product_id JOIN users u ON u.id = r.user_id JOIN order_items oi ON oi.id = r.order_item_id
       WHERE p.store_id = $1 ORDER BY (r.seller_reply IS NULL) DESC, r.created_at DESC LIMIT 100`,
      [store.id],
    );
  }

  async reply(user: AuthUser, reviewId: string, reply: string) {
    const store = await this.access.store(user, { allowSuspended: true });
    const done = await many(
      this.db,
      `UPDATE reviews r SET seller_reply = $3, replied_at = now() FROM products p
       WHERE r.id = $1 AND p.id = r.product_id AND p.store_id = $2 RETURNING r.id`,
      [reviewId, store.id, reply.trim()],
    );
    if (!done.length) throw new NotFoundException("Ulasan tidak ditemukan");
    return this.reviews(user);
  }
}
