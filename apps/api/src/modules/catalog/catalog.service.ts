import { Injectable, NotFoundException } from "@nestjs/common";
import { DataSource } from "typeorm";
import { many, one } from "../../common/sql";
import { CARD_COLUMNS, CARD_FROM, type ProductCard, VISIBLE } from "./product-sql";

export type SearchInput = {
  q?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  rating?: number;
  city?: string;
  store?: string;
  sort?: "relevan" | "terlaris" | "terbaru" | "termurah" | "termahal" | "rating";
  page?: number;
  pageSize?: number;
};

/** Turns free text into a prefix OR query: "kopi arab" → "kopi:* & arab:*". */
export function searchQuery(text: string): string | null {
  const words = (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => w.length > 1).slice(0, 8);
  return words.length ? words.map((w) => `${w}:*`).join(" & ") : null;
}

@Injectable()
export class CatalogService {
  constructor(private readonly db: DataSource) {}

  categories() {
    return many(
      this.db,
      `SELECT c.slug, c.name, c.description,
              (SELECT count(*)::int FROM products p JOIN stores s ON s.id = p.store_id WHERE p.category_id = c.id AND ${VISIBLE}) AS "productCount"
       FROM categories c ORDER BY c.position`,
    );
  }

  async home() {
    const [categories, flashSale, popular, newest, stores] = await Promise.all([
      this.categories(),
      this.activeFlashSale(),
      many<ProductCard>(this.db, `SELECT ${CARD_COLUMNS} ${CARD_FROM} WHERE ${VISIBLE} ORDER BY p.sold_count DESC, p.rating_avg DESC LIMIT 10`),
      many<ProductCard>(this.db, `SELECT ${CARD_COLUMNS} ${CARD_FROM} WHERE ${VISIBLE} ORDER BY p.created_at DESC LIMIT 10`),
      many(
        this.db,
        `SELECT s.name, s.slug, s.tagline, s.city,
                count(p.*)::int AS "productCount",
                coalesce(round(sum(p.rating_avg * p.rating_count) / nullif(sum(p.rating_count), 0), 1), 0)::float AS rating,
                (SELECT i.url FROM products p2 JOIN product_images i ON i.product_id = p2.id
                   WHERE p2.store_id = s.id AND p2.status = 'ACTIVE' ORDER BY p2.sold_count DESC, i.position LIMIT 1) AS image
         FROM stores s LEFT JOIN products p ON p.store_id = s.id AND p.status = 'ACTIVE'
         WHERE s.status = 'ACTIVE'
         GROUP BY s.id ORDER BY sum(p.sold_count) DESC NULLS LAST LIMIT 4`,
      ),
    ]);
    return { categories, flashSale, popular, newest, stores };
  }

  /** The flash sale running now, with each item's sale price and how much of the quota is left. */
  async activeFlashSale() {
    const sale = await one<{ id: string; name: string; endsAt: string }>(
      this.db,
      `SELECT id, name, ends_at AS "endsAt" FROM flash_sales WHERE now() BETWEEN starts_at AND ends_at ORDER BY ends_at LIMIT 1`,
    );
    if (!sale) return null;
    const items = await many(
      this.db,
      `SELECT fi.id AS "flashItemId", fi.sale_price AS "salePrice", fi.quota, fi.sold, v.name AS "variantName", v.price AS "originalPrice",
              ${CARD_COLUMNS}
       FROM flash_sale_items fi
       JOIN product_variants v ON v.id = fi.variant_id
       JOIN products p ON p.id = v.product_id
       JOIN stores s ON s.id = p.store_id
       JOIN categories c ON c.id = p.category_id
       WHERE fi.flash_sale_id = $1 AND ${VISIBLE} AND v.active
       ORDER BY (fi.sold::float / fi.quota) DESC, fi.sale_price`,
      [sale.id],
    );
    return { ...sale, items };
  }

  async search(input: SearchInput) {
    const pageSize = Math.min(Math.max(input.pageSize ?? 24, 1), 60);
    const page = Math.max(input.page ?? 1, 1);
    const where = [VISIBLE];
    const params: unknown[] = [];
    const add = (sql: string, value: unknown) => {
      params.push(value);
      where.push(sql.replace("?", `$${params.length}`));
    };
    const tsq = input.q ? searchQuery(input.q) : null;
    if (input.q && !tsq) return { items: [], total: 0, page, pageSize };
    if (tsq) add(`p.tsv @@ to_tsquery('simple', ?)`, tsq);
    if (input.category) add(`c.slug = ?`, input.category);
    if (input.store) add(`s.slug = ?`, input.store);
    if (input.minPrice) add(`p.min_price >= ?`, input.minPrice);
    if (input.maxPrice) add(`p.min_price <= ?`, input.maxPrice);
    if (input.rating) add(`p.rating_avg >= ?`, input.rating);
    if (input.city) add(`s.city = ?`, input.city);

    const tsParam = tsq ? `$${params.indexOf(tsq) + 1}` : null;
    const order = {
      relevan: tsParam ? `ts_rank(p.tsv, to_tsquery('simple', ${tsParam})) DESC, p.sold_count DESC` : `p.sold_count DESC, p.rating_avg DESC`,
      terlaris: `p.sold_count DESC`,
      terbaru: `p.created_at DESC`,
      termurah: `p.min_price ASC`,
      termahal: `p.min_price DESC`,
      rating: `p.rating_avg DESC, p.rating_count DESC`,
    }[input.sort ?? "relevan"];

    const filter = where.join(" AND ");
    const [items, count, cities] = await Promise.all([
      many<ProductCard>(this.db, `SELECT ${CARD_COLUMNS} ${CARD_FROM} WHERE ${filter} ORDER BY ${order}, p.id LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`, params),
      one<{ total: number }>(this.db, `SELECT count(*)::int AS total ${CARD_FROM} WHERE ${filter}`, params),
      many<{ city: string }>(this.db, `SELECT DISTINCT s.city FROM stores s WHERE s.status = 'ACTIVE' ORDER BY s.city`),
    ]);
    return { items, total: count?.total ?? 0, page, pageSize, cities: cities.map((c) => c.city) };
  }

  async product(slug: string) {
    const product = await one<Record<string, unknown> & { id: string; category_id: number; store_id: string }>(
      this.db,
      `SELECT p.id, p.name, p.slug, p.description, p.weight_grams AS "weightGrams", p.sold_count AS "soldCount",
              p.rating_avg::float AS rating, p.rating_count AS "ratingCount", p.min_price AS price,
              p.category_id, p.store_id, c.slug AS "categorySlug", c.name AS "categoryName",
              json_build_object('name', s.name, 'slug', s.slug, 'city', s.city, 'province', s.province, 'tagline', s.tagline,
                'createdAt', s.created_at,
                'productCount', (SELECT count(*)::int FROM products x WHERE x.store_id = s.id AND x.status = 'ACTIVE')) AS store
       FROM products p JOIN stores s ON s.id = p.store_id JOIN categories c ON c.id = p.category_id
       WHERE p.slug = $1 AND ${VISIBLE}`,
      [slug],
    );
    if (!product) throw new NotFoundException("Produk tidak ditemukan atau sudah tidak dijual");

    const [variants, images, ratingBreakdown, reviews, related] = await Promise.all([
      many(
        this.db,
        `SELECT v.id, v.name, v.price, v.stock,
                fs.sale_price AS "flashPrice", fs.quota AS "flashQuota", fs.sold AS "flashSold", fs.ends_at AS "flashEndsAt"
         FROM product_variants v
         LEFT JOIN LATERAL (
           SELECT fi.sale_price, fi.quota, fi.sold, f.ends_at FROM flash_sale_items fi JOIN flash_sales f ON f.id = fi.flash_sale_id
           WHERE fi.variant_id = v.id AND now() BETWEEN f.starts_at AND f.ends_at AND fi.sold < fi.quota
           ORDER BY fi.sale_price LIMIT 1
         ) fs ON true
         WHERE v.product_id = $1 AND v.active ORDER BY v.position, v.price`,
        [product.id],
      ),
      many(this.db, `SELECT url, credit, credit_url AS "creditUrl" FROM product_images WHERE product_id = $1 ORDER BY position`, [product.id]),
      many<{ rating: number; count: number }>(
        this.db,
        `SELECT r.n AS rating, count(rv.*)::int AS count FROM generate_series(1, 5) r(n)
         LEFT JOIN reviews rv ON rv.rating = r.n AND rv.product_id = $1 GROUP BY r.n ORDER BY r.n DESC`,
        [product.id],
      ),
      this.reviews(product.id, 1),
      many<ProductCard>(
        this.db,
        `SELECT ${CARD_COLUMNS} ${CARD_FROM} WHERE ${VISIBLE} AND p.category_id = $1 AND p.id <> $2 ORDER BY p.sold_count DESC LIMIT 6`,
        [product.category_id, product.id],
      ),
    ]);
    const { category_id: _c, store_id: _s, ...rest } = product;
    return { ...rest, variants, images, ratingBreakdown, reviews, related };
  }

  async reviews(productId: string, page = 1, rating?: number) {
    const params: unknown[] = [productId];
    let filter = "";
    if (rating) {
      params.push(rating);
      filter = `AND r.rating = $2`;
    }
    return many(
      this.db,
      `SELECT r.id, r.rating, r.body, r.seller_reply AS "sellerReply", r.replied_at AS "repliedAt", r.created_at AS "createdAt",
              regexp_replace(u.name, '^(\\S)\\S*', '\\1***') AS "buyerName", oi.variant_name AS "variantName"
       FROM reviews r JOIN users u ON u.id = r.user_id JOIN order_items oi ON oi.id = r.order_item_id
       WHERE r.product_id = $1 ${filter}
       ORDER BY (r.body IS NOT NULL) DESC, r.created_at DESC LIMIT 10 OFFSET ${(Math.max(page, 1) - 1) * 10}`,
      params,
    );
  }

  async reviewsBySlug(slug: string, page: number, rating?: number) {
    const product = await one<{ id: string }>(this.db, `SELECT id FROM products WHERE slug = $1`, [slug]);
    if (!product) throw new NotFoundException("Produk tidak ditemukan");
    return this.reviews(product.id, page, rating);
  }

  async store(slug: string) {
    const store = await one<{ id: string }>(
      this.db,
      `SELECT s.id, s.name, s.slug, s.tagline, s.description, s.city, s.province, s.created_at AS "createdAt",
              count(p.*)::int AS "productCount", coalesce(sum(p.sold_count), 0)::int AS "soldCount",
              coalesce(round(sum(p.rating_avg * p.rating_count) / nullif(sum(p.rating_count), 0), 1), 0)::float AS rating,
              coalesce(sum(p.rating_count), 0)::int AS "ratingCount"
       FROM stores s LEFT JOIN products p ON p.store_id = s.id AND p.status = 'ACTIVE'
       WHERE s.slug = $1 AND s.status = 'ACTIVE' GROUP BY s.id`,
      [slug],
    );
    if (!store) throw new NotFoundException("Toko tidak ditemukan");
    const { id, ...rest } = store;
    void id;
    return rest;
  }
}
