import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { DataSource } from "typeorm";
import { many, one, type Queryable } from "../../common/sql";
import type { AuthUser } from "../auth/auth.types";

/** Variant rows with everything checkout needs, including the active flash-sale slot if any. */
export const LINE_SQL = `
  SELECT v.id AS "variantId", v.name AS "variantName", v.price AS "originalPrice", v.stock, v.active,
         p.id AS "productId", p.name AS "productName", p.slug AS "productSlug", p.weight_grams AS "weightGrams",
         p.status AS "productStatus", c.slug AS "categorySlug",
         (SELECT url FROM product_images i WHERE i.product_id = p.id ORDER BY position LIMIT 1) AS image,
         s.id AS "storeId", s.name AS "storeName", s.slug AS "storeSlug", s.city AS "storeCity", s.province AS "storeProvince",
         s.status AS "storeStatus", s.owner_id AS "storeOwnerId",
         fs.id AS "flashItemId", fs.sale_price AS "flashPrice", (fs.quota - fs.sold) AS "flashRemaining"
  FROM product_variants v
  JOIN products p ON p.id = v.product_id
  JOIN categories c ON c.id = p.category_id
  JOIN stores s ON s.id = p.store_id
  LEFT JOIN LATERAL (
    SELECT fi.id, fi.sale_price, fi.quota, fi.sold FROM flash_sale_items fi JOIN flash_sales f ON f.id = fi.flash_sale_id
    WHERE fi.variant_id = v.id AND now() BETWEEN f.starts_at AND f.ends_at AND fi.sold < fi.quota
    ORDER BY fi.sale_price LIMIT 1
  ) fs ON true`;

export type Line = {
  variantId: string;
  variantName: string;
  originalPrice: number;
  stock: number;
  active: boolean;
  productId: string;
  productName: string;
  productSlug: string;
  weightGrams: number;
  productStatus: string;
  categorySlug: string;
  image: string | null;
  storeId: string;
  storeName: string;
  storeSlug: string;
  storeCity: string;
  storeProvince: string;
  storeStatus: string;
  storeOwnerId: string;
  flashItemId: string | null;
  flashPrice: number | null;
  flashRemaining: number | null;
};

/** Why a line cannot be bought right now, or null if it can. */
export function unavailableReason(line: Line, quantity: number, buyerId: string): string | null {
  if (line.storeOwnerId === buyerId) return "Produk dari tokomu sendiri";
  if (!line.active || line.productStatus !== "ACTIVE" || line.storeStatus !== "ACTIVE") return "Produk tidak lagi dijual";
  if (line.stock === 0) return "Stok habis";
  if (quantity > line.stock) return `Stok tersisa ${line.stock}`;
  return null;
}

/** Flash price applies only while the whole quantity fits in the remaining flash quota. */
export function effectivePrice(line: Pick<Line, "originalPrice" | "flashPrice" | "flashRemaining">, quantity: number) {
  const flash = line.flashPrice !== null && line.flashRemaining !== null && quantity <= line.flashRemaining;
  return { price: flash ? line.flashPrice! : line.originalPrice, flash };
}

export async function loadLines(db: Queryable, variantIds: string[]): Promise<Map<string, Line>> {
  if (!variantIds.length) return new Map();
  const rows = await many<Line>(db, `${LINE_SQL} WHERE v.id = ANY($1::uuid[])`, [`{${variantIds.join(",")}}`]);
  return new Map(rows.map((row) => [row.variantId, row]));
}

@Injectable()
export class CartService {
  constructor(private readonly db: DataSource) {}

  async get(user: AuthUser) {
    const rows = await many<Line & { quantity: number; selected: boolean }>(
      this.db,
      `SELECT x.*, ci.quantity, ci.selected FROM cart_items ci
       JOIN LATERAL (${LINE_SQL} WHERE v.id = ci.variant_id) x ON true
       WHERE ci.user_id = $1 ORDER BY ci.created_at DESC`,
      [user.id],
    );
    const groups = new Map<string, { store: { id: string; name: string; slug: string; city: string }; items: unknown[] }>();
    let subtotal = 0;
    let selectedCount = 0;
    for (const row of rows) {
      const problem = unavailableReason(row, row.quantity, user.id);
      const { price, flash } = effectivePrice(row, row.quantity);
      if (row.selected && !problem) {
        subtotal += price * row.quantity;
        selectedCount += row.quantity;
      }
      const group = groups.get(row.storeId) ?? { store: { id: row.storeId, name: row.storeName, slug: row.storeSlug, city: row.storeCity }, items: [] };
      group.items.push({
        variantId: row.variantId,
        productName: row.productName,
        productSlug: row.productSlug,
        variantName: row.variantName,
        categorySlug: row.categorySlug,
        image: row.image,
        price,
        originalPrice: row.originalPrice,
        flash,
        quantity: row.quantity,
        stock: row.stock,
        selected: row.selected,
        problem,
      });
      groups.set(row.storeId, group);
    }
    return { groups: [...groups.values()], subtotal, selectedCount, itemCount: rows.reduce((sum, row) => sum + row.quantity, 0) };
  }

  async add(user: AuthUser, variantId: string, quantity: number) {
    const line = (await loadLines(this.db, [variantId])).get(variantId);
    if (!line) throw new NotFoundException("Produk tidak ditemukan");
    const existing = await one<{ quantity: number }>(this.db, `SELECT quantity FROM cart_items WHERE user_id = $1 AND variant_id = $2`, [user.id, variantId]);
    const total = (existing?.quantity ?? 0) + quantity;
    const problem = unavailableReason(line, total, user.id);
    if (problem) throw new BadRequestException(problem === `Stok tersisa ${line.stock}` ? `Stok tersisa ${line.stock}, di keranjangmu sudah ada ${existing?.quantity ?? 0}` : problem);
    await this.db.query(
      `INSERT INTO cart_items (user_id, variant_id, quantity) VALUES ($1, $2, $3)
       ON CONFLICT (user_id, variant_id) DO UPDATE SET quantity = EXCLUDED.quantity, selected = true`,
      [user.id, variantId, total],
    );
    return this.get(user);
  }

  async update(user: AuthUser, variantId: string, input: { quantity?: number; selected?: boolean }) {
    if (input.quantity !== undefined) {
      const line = (await loadLines(this.db, [variantId])).get(variantId);
      if (line && input.quantity > line.stock) throw new BadRequestException(`Stok tersisa ${line.stock}`);
    }
    await this.db.query(
      `UPDATE cart_items SET quantity = coalesce($3, quantity), selected = coalesce($4, selected) WHERE user_id = $1 AND variant_id = $2`,
      [user.id, variantId, input.quantity ?? null, input.selected ?? null],
    );
    return this.get(user);
  }

  async remove(user: AuthUser, variantId: string) {
    await this.db.query(`DELETE FROM cart_items WHERE user_id = $1 AND variant_id = $2`, [user.id, variantId]);
    return this.get(user);
  }

  async selectAll(user: AuthUser, selected: boolean, storeId?: string) {
    await this.db.query(
      `UPDATE cart_items ci SET selected = $2 WHERE ci.user_id = $1
       AND ($3::uuid IS NULL OR ci.variant_id IN (SELECT v.id FROM product_variants v JOIN products p ON p.id = v.product_id WHERE p.store_id = $3))`,
      [user.id, selected, storeId ?? null],
    );
    return this.get(user);
  }
}
