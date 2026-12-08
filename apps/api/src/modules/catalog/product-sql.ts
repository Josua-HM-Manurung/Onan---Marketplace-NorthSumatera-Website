/** Shared SQL for product cards: only ACTIVE products of ACTIVE stores are ever public. */
export const VISIBLE = `p.status = 'ACTIVE' AND s.status = 'ACTIVE'`;

/** Active flash-sale price for a product (cheapest variant still within quota), or null. */
export const FLASH_PRICE = `(
  SELECT min(fi.sale_price) FROM flash_sale_items fi
  JOIN flash_sales f ON f.id = fi.flash_sale_id
  JOIN product_variants fv ON fv.id = fi.variant_id
  WHERE fv.product_id = p.id AND fv.active AND now() BETWEEN f.starts_at AND f.ends_at AND fi.sold < fi.quota
)`;

export const CARD_COLUMNS = `
  p.id, p.name, p.slug, p.min_price AS "price", p.sold_count AS "soldCount",
  p.rating_avg::float AS "rating", p.rating_count AS "ratingCount",
  c.slug AS "categorySlug", c.name AS "categoryName",
  s.name AS "storeName", s.slug AS "storeSlug", s.city AS "storeCity",
  (SELECT i.url FROM product_images i WHERE i.product_id = p.id ORDER BY i.position LIMIT 1) AS "image",
  ${FLASH_PRICE} AS "flashPrice",
  (SELECT coalesce(sum(v.stock), 0)::int FROM product_variants v WHERE v.product_id = p.id AND v.active) AS "stock"`;

export const CARD_FROM = `FROM products p JOIN stores s ON s.id = p.store_id JOIN categories c ON c.id = p.category_id`;

export type ProductCard = {
  id: string;
  name: string;
  slug: string;
  price: number;
  soldCount: number;
  rating: number;
  ratingCount: number;
  categorySlug: string;
  categoryName: string;
  storeName: string;
  storeSlug: string;
  storeCity: string;
  image: string | null;
  flashPrice: number | null;
  stock: number;
};
