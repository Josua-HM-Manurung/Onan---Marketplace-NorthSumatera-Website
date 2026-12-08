import { refreshRating } from "../../modules/orders/order-flow";
import { orderCode, paymentCode, slugify } from "../../common/slug";
import { many, one, type Queryable } from "../../common/sql";
import { CATEGORIES, REVIEW_TEXTS, STORES } from "./catalog-data";
import type { FoundPhoto } from "./photos";

export type SeedOptions = {
  db: Queryable;
  password: string;
  hashPassword(password: string): Promise<string>;
  findPhoto(search: string, used: Set<string>): Promise<FoundPhoto | null>;
  log(message: string): void;
};

export const DEMO_ACCOUNTS = {
  buyer: { name: "Rina Simanjuntak", email: "pembeli@onan.local" },
  admin: { name: "Admin Onan", email: "admin@onan.local" },
  seller: STORES[0].owner,
};

const BUYERS = [
  { name: "Andreas Siregar", email: "andreas@onan.local", city: "Medan", province: "Sumatera Utara" },
  { name: "Lestari Hutapea", email: "lestari@onan.local", city: "Jakarta Selatan", province: "DKI Jakarta" },
  { name: "Yohana Sinaga", email: "yohana@onan.local", city: "Bandung", province: "Jawa Barat" },
  { name: "Ferdinan Tambunan", email: "ferdinan@onan.local", city: "Pekanbaru", province: "Riau" },
  { name: "Grace Pardede", email: "grace@onan.local", city: "Surabaya", province: "Jawa Timur" },
];

function prng(seed: number) {
  let s = seed;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

const daysAgo = (days: number, hour = 10) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, Math.floor((days * 37) % 60), 0, 0);
  return d;
};

type VariantRow = { id: string; product_id: string; name: string; price: number; product_name: string; store_id: string; store_slug: string; image: string | null };

export async function runDemoSeed(options: SeedOptions) {
  const { db, log } = options;
  const random = prng(20261208);

  // Start from a clean slate (demo data only lives in this database).
  await db.query(`TRUNCATE reviews, order_events, order_items, orders, voucher_usages, payments, flash_sale_items, flash_sales,
    vouchers, cart_items, addresses, product_images, product_variants, products, categories, stores, users RESTART IDENTITY CASCADE`);

  const hash = await options.hashPassword(options.password);
  const createUser = async (name: string, email: string, role = "BUYER", phone: string | null = null) =>
    (await one<{ id: string }>(db, `INSERT INTO users (name, email, password_hash, role, phone) VALUES ($1, $2, $3, $4, $5) RETURNING id`, [name, email, hash, role, phone]))!.id;

  await createUser(DEMO_ACCOUNTS.admin.name, DEMO_ACCOUNTS.admin.email, "ADMIN");
  const buyerId = await createUser(DEMO_ACCOUNTS.buyer.name, DEMO_ACCOUNTS.buyer.email, "BUYER", "081234567890");
  await db.query(
    `INSERT INTO addresses (user_id, label, recipient, phone, province, city, district, postal_code, street, is_default)
     VALUES ($1, 'Rumah', 'Rina Simanjuntak', '081234567890', 'DKI Jakarta', 'Jakarta Selatan', 'Tebet', '12810', 'Jl. Tebet Raya No. 12, RT 03/RW 05', true),
            ($1, 'Kantor', 'Rina Simanjuntak', '081234567890', 'Sumatera Utara', 'Medan', 'Medan Baru', '20153', 'Jl. Dr. Mansyur No. 8', false)`,
    [buyerId],
  );

  for (const [position, category] of CATEGORIES.entries()) {
    await db.query(`INSERT INTO categories (slug, name, description, position) VALUES ($1, $2, $3, $4)`, [category.slug, category.name, category.description, position]);
  }
  const categoryIds = new Map((await many<{ id: number; slug: string }>(db, `SELECT id, slug FROM categories`)).map((c) => [c.slug, c.id]));

  const usedPhotos = new Set<string>();
  let photoCount = 0;
  let productCount = 0;
  for (const [storeIndex, store] of STORES.entries()) {
    const ownerId = await createUser(store.owner.name, store.owner.email, "BUYER", `08126${String(1000000 + storeIndex * 1111).slice(0, 7)}`);
    const storeRow = await one<{ id: string }>(
      db,
      `INSERT INTO stores (owner_id, name, slug, tagline, description, province, city, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [ownerId, store.name, store.slug, store.tagline, store.description, store.province, store.city, daysAgo(120 - storeIndex * 15).toISOString()],
    );
    for (const [index, product] of store.products.entries()) {
      const row = await one<{ id: string }>(
        db,
        `INSERT INTO products (store_id, category_id, name, slug, description, weight_grams, sold_count, created_at, min_price)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
        [
          storeRow!.id,
          categoryIds.get(product.category),
          product.name,
          slugify(product.name),
          product.description,
          product.weight,
          product.sold ?? 0,
          daysAgo(90 - storeIndex * 10 - index * 3).toISOString(),
          Math.min(...product.variants.map((v) => v.price)),
        ],
      );
      for (const [position, variant] of product.variants.entries()) {
        await db.query(`INSERT INTO product_variants (product_id, name, sku, price, stock, position) VALUES ($1, $2, $3, $4, $5, $6)`, [
          row!.id,
          variant.name,
          `${store.slug.slice(0, 3).toUpperCase()}-${index + 1}${position + 1}`,
          variant.price,
          variant.stock,
          position,
        ]);
      }
      const photo = await options.findPhoto(product.photo, usedPhotos);
      if (photo) {
        photoCount++;
        await db.query(`INSERT INTO product_images (product_id, url, credit, credit_url, position) VALUES ($1, $2, $3, $4, 0)`, [row!.id, photo.url, photo.credit, photo.creditUrl]);
      }
      productCount++;
    }
  }
  log(`🏪 ${STORES.length} toko dan ${productCount} produk dibuat (${photoCount} dengan foto dari Wikimedia Commons)`);

  const variants = await many<VariantRow>(
    db,
    `SELECT v.id, v.product_id, v.name, v.price, p.name AS product_name, p.store_id, s.slug AS store_slug,
            (SELECT url FROM product_images i WHERE i.product_id = p.id ORDER BY position LIMIT 1) AS image
     FROM product_variants v JOIN products p ON p.id = v.product_id JOIN stores s ON s.id = p.store_id ORDER BY p.created_at, v.position`,
  );

  await db.query(
    `INSERT INTO vouchers (code, description, type, value, max_discount, min_spend, quota, per_user_limit, starts_at, ends_at) VALUES
     ('HORAS10', 'Diskon 10% hingga Rp30.000, minimal belanja Rp100.000', 'PERCENT', 10, 30000, 100000, 500, 2, now() - interval '7 days', now() + interval '60 days'),
     ('ONGKIRHEMAT', 'Potongan Rp15.000, minimal belanja Rp150.000', 'FIXED', 15000, NULL, 150000, 200, 1, now() - interval '7 days', now() + interval '60 days'),
     ('PEMBELIBARU', 'Potongan Rp25.000 untuk pembeli baru, minimal belanja Rp75.000', 'FIXED', 25000, NULL, 75000, 1000, 1, now() - interval '7 days', now() + interval '90 days')`,
  );

  // A flash sale that is live right now (re-run the seed to restart it).
  const sale = await one<{ id: string }>(db, `INSERT INTO flash_sales (name, starts_at, ends_at) VALUES ('Flash Sale Horas', now() - interval '2 hours', now() + interval '3 days') RETURNING id`);
  const flashPicks = [
    { product: "Kopi Arabika Lintong Biji Sangrai", discount: 0.3, quota: 30, sold: 21 },
    { product: "Ulos Sadum Warna-warni", discount: 0.25, quota: 10, sold: 6 },
    { product: "Sambal Andaliman Pedas Getir", discount: 0.35, quota: 40, sold: 33 },
    { product: "Bika Ambon Medan Pandan", discount: 0.2, quota: 20, sold: 8 },
    { product: "Tas Anyaman Pandan Motif Batak", discount: 0.3, quota: 15, sold: 4 },
    { product: "Kopi Sidikalang Robusta Bubuk", discount: 0.25, quota: 50, sold: 44 },
  ];
  for (const pick of flashPicks) {
    const variant = variants.find((v) => v.product_name === pick.product)!;
    await db.query(`INSERT INTO flash_sale_items (flash_sale_id, variant_id, sale_price, quota, sold) VALUES ($1, $2, $3, $4, $5)`, [
      sale!.id,
      variant.id,
      Math.round((variant.price * (1 - pick.discount)) / 500) * 500,
      pick.quota,
      pick.sold,
    ]);
  }
  log("⚡ Flash sale aktif selama 3 hari dan 3 voucher dibuat (HORAS10, ONGKIRHEMAT, PEMBELIBARU)");

  /** Inserts a finished order history entry directly (the real flow is exercised by the app itself). */
  const createOrder = async (input: {
    buyerId: string;
    address: Record<string, string>;
    lines: { variant: VariantRow; quantity: number }[];
    status: "PAID" | "PROCESSING" | "SHIPPED" | "COMPLETED";
    createdDaysAgo: number;
  }) => {
    const created = daysAgo(input.createdDaysAgo, 9 + Math.floor(random() * 11));
    const subtotal = input.lines.reduce((sum, line) => sum + line.variant.price * line.quantity, 0);
    const shipping = 9000 + Math.floor(random() * 6) * 3000;
    const payment = await one<{ id: string }>(
      db,
      `INSERT INTO payments (code, user_id, status, gateway, method, subtotal, shipping_total, total, expires_at, paid_at, created_at)
       VALUES ($1, $2, 'PAID', 'simulation', $3, $4, $5, $6, $7, $8, $7) RETURNING id`,
      [paymentCode(created), input.buyerId, ["QRIS", "Transfer Virtual Account", "GoPay"][Math.floor(random() * 3)], subtotal, shipping, subtotal + shipping, created.toISOString(), new Date(created.getTime() + 600_000).toISOString()],
    );
    const shippedAt = new Date(created.getTime() + 86_400_000);
    const completedAt = new Date(created.getTime() + 4 * 86_400_000);
    const order = await one<{ id: string }>(
      db,
      `INSERT INTO orders (code, payment_id, buyer_id, store_id, status, subtotal, shipping_cost, total, courier_service, courier_label, tracking_number,
                           address, created_at, paid_at, shipped_at, completed_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'REGULER', 'Reguler (2–4 hari)', $9, $10::jsonb, $11, $12, $13, $14) RETURNING id`,
      [
        orderCode(input.lines[0].variant.store_slug, created),
        payment!.id,
        input.buyerId,
        input.lines[0].variant.store_id,
        input.status,
        subtotal,
        shipping,
        subtotal + shipping,
        input.status === "SHIPPED" || input.status === "COMPLETED" ? `ONN${String(Math.floor(random() * 1e10)).padStart(10, "0")}` : null,
        JSON.stringify(input.address),
        created.toISOString(),
        new Date(created.getTime() + 600_000).toISOString(),
        input.status === "SHIPPED" || input.status === "COMPLETED" ? shippedAt.toISOString() : null,
        input.status === "COMPLETED" ? completedAt.toISOString() : null,
      ],
    );
    const items: string[] = [];
    for (const line of input.lines) {
      const item = await one<{ id: string }>(
        db,
        `INSERT INTO order_items (order_id, product_id, variant_id, product_name, variant_name, image_url, price, original_price, quantity)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $7, $8) RETURNING id`,
        [order!.id, line.variant.product_id, line.variant.id, line.variant.product_name, line.variant.name, line.variant.image, line.variant.price, line.quantity],
      );
      items.push(item!.id);
    }
    const steps: [string, string, Date][] = [
      ["AWAITING_PAYMENT", "Pesanan dibuat, menunggu pembayaran", created],
      ["PAID", "Pembayaran diterima", new Date(created.getTime() + 600_000)],
    ];
    if (["PROCESSING", "SHIPPED", "COMPLETED"].includes(input.status)) steps.push(["PROCESSING", "Penjual sedang mengemas pesanan", new Date(created.getTime() + 3_600_000)]);
    if (["SHIPPED", "COMPLETED"].includes(input.status)) steps.push(["SHIPPED", "Dikirim melalui kurir Reguler", shippedAt]);
    if (input.status === "COMPLETED") steps.push(["COMPLETED", "Pembeli mengonfirmasi pesanan diterima", completedAt]);
    for (const [status, note, at] of steps) {
      await db.query(`INSERT INTO order_events (order_id, status, note, created_at) VALUES ($1, $2, $3, $4)`, [order!.id, status, note, at.toISOString()]);
    }
    return { orderId: order!.id, items };
  };

  // Past buyers: completed orders with reviews across the catalog (gives ratings and seller charts).
  const buyerIds: { id: string; address: Record<string, string> }[] = [];
  for (const buyer of BUYERS) {
    const id = await createUser(buyer.name, buyer.email);
    buyerIds.push({
      id,
      address: { label: "Rumah", recipient: buyer.name, phone: "081300000000", province: buyer.province, city: buyer.city, district: "-", postalCode: "20000", street: "Alamat demo" },
    });
  }
  const productIds = [...new Set(variants.map((v) => v.product_id))];
  let reviewCount = 0;
  for (const [index, productId] of productIds.entries()) {
    const productVariants = variants.filter((v) => v.product_id === productId);
    const orders = 1 + Math.floor(random() * 3);
    for (let n = 0; n < orders; n++) {
      const buyer = buyerIds[(index + n) % buyerIds.length];
      const variant = productVariants[Math.floor(random() * productVariants.length)];
      const { items } = await createOrder({ buyerId: buyer.id, address: buyer.address, lines: [{ variant, quantity: 1 + Math.floor(random() * 2) }], status: "COMPLETED", createdDaysAgo: 2 + Math.floor(random() * 27) });
      const roll = random();
      const rating = roll < 0.65 ? 5 : roll < 0.92 ? 4 : 3;
      const texts = REVIEW_TEXTS[rating];
      await db.query(`INSERT INTO reviews (order_item_id, product_id, user_id, rating, body, created_at) VALUES ($1, $2, $3, $4, $5, now() - interval '1 day')`, [
        items[0],
        productId,
        buyer.id,
        rating,
        random() < 0.8 ? texts[Math.floor(random() * texts.length)] : null,
      ]);
      reviewCount++;
    }
    await refreshRating(db, productId);
  }
  await db.query(
    `UPDATE reviews SET seller_reply = 'Terima kasih banyak atas ulasannya. Horas, semoga berkenan belanja lagi!', replied_at = now()
     WHERE id IN (SELECT id FROM reviews WHERE rating = 5 ORDER BY id LIMIT 6)`,
  );

  // The demo buyer's own orders, one in each interesting state.
  const buyerAddress = { label: "Rumah", recipient: "Rina Simanjuntak", phone: "081234567890", province: "DKI Jakarta", city: "Jakarta Selatan", district: "Tebet", postalCode: "12810", street: "Jl. Tebet Raya No. 12, RT 03/RW 05" };
  const pick = (name: string, n = 0) => variants.filter((v) => v.product_name === name)[n];
  await createOrder({ buyerId, address: buyerAddress, lines: [{ variant: pick("Kopi Arabika Lintong Biji Sangrai"), quantity: 2 }, { variant: pick("Kopi Sidikalang Robusta Bubuk"), quantity: 1 }], status: "COMPLETED", createdDaysAgo: 12 });
  await createOrder({ buyerId, address: buyerAddress, lines: [{ variant: pick("Ulos Mangiring Selendang"), quantity: 1 }], status: "SHIPPED", createdDaysAgo: 2 });
  await createOrder({ buyerId, address: buyerAddress, lines: [{ variant: pick("Ulos Ragi Hotang Tenun Tangan"), quantity: 1 }, { variant: pick("Sarung Tenun Motif Gorga", 1), quantity: 1 }], status: "PAID", createdDaysAgo: 0 });
  await createOrder({ buyerId: buyerIds[1].id, address: buyerIds[1].address, lines: [{ variant: pick("Songket Batak Benang Emas"), quantity: 1 }], status: "PROCESSING", createdDaysAgo: 1 });

  await db.query(`INSERT INTO cart_items (user_id, variant_id, quantity) VALUES ($1, $2, 1), ($1, $3, 2)`, [
    buyerId,
    pick("Bika Ambon Medan Pandan").id,
    pick("Kacang Sihobuk Tarutung").id,
  ]);
  log(`🧾 Riwayat pesanan dan ${reviewCount} ulasan dibuat; keranjang demo berisi 2 produk`);
}
