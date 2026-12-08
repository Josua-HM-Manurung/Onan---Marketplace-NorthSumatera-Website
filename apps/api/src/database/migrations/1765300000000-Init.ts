import type { MigrationInterface, QueryRunner } from "typeorm";

export class Init1765300000000 implements MigrationInterface {
  name = "Init1765300000000";

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TYPE user_role AS ENUM ('BUYER', 'ADMIN')`);
    await q.query(`CREATE TYPE store_status AS ENUM ('ACTIVE', 'SUSPENDED')`);
    await q.query(`CREATE TYPE product_status AS ENUM ('DRAFT', 'ACTIVE', 'ARCHIVED', 'BLOCKED')`);
    await q.query(`CREATE TYPE voucher_type AS ENUM ('PERCENT', 'FIXED')`);
    await q.query(`CREATE TYPE payment_status AS ENUM ('PENDING', 'PAID', 'EXPIRED', 'FAILED', 'CANCELLED')`);
    await q.query(
      `CREATE TYPE order_status AS ENUM ('AWAITING_PAYMENT', 'PAID', 'PROCESSING', 'SHIPPED', 'COMPLETED', 'CANCELLED')`,
    );

    await q.query(`
      CREATE TABLE users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name varchar(120) NOT NULL,
        email varchar(160) NOT NULL,
        password_hash varchar(100) NOT NULL,
        phone varchar(20),
        role user_role NOT NULL DEFAULT 'BUYER',
        created_at timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(`CREATE UNIQUE INDEX uq_users_email ON users (lower(email))`);

    // One store per user: any buyer can open a store and becomes a seller.
    await q.query(`
      CREATE TABLE stores (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        owner_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        name varchar(80) NOT NULL,
        slug varchar(90) NOT NULL UNIQUE,
        tagline varchar(160),
        description text,
        province varchar(60) NOT NULL,
        city varchar(80) NOT NULL,
        status store_status NOT NULL DEFAULT 'ACTIVE',
        created_at timestamptz NOT NULL DEFAULT now()
      )`);

    await q.query(`
      CREATE TABLE categories (
        id serial PRIMARY KEY,
        slug varchar(60) NOT NULL UNIQUE,
        name varchar(60) NOT NULL,
        description varchar(200),
        position int NOT NULL DEFAULT 0
      )`);

    await q.query(`
      CREATE TABLE products (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
        category_id int NOT NULL REFERENCES categories(id),
        name varchar(140) NOT NULL,
        slug varchar(170) NOT NULL UNIQUE,
        description text NOT NULL DEFAULT '',
        weight_grams int NOT NULL CHECK (weight_grams > 0),
        status product_status NOT NULL DEFAULT 'ACTIVE',
        min_price int NOT NULL DEFAULT 0,
        sold_count int NOT NULL DEFAULT 0,
        rating_avg numeric(3, 2) NOT NULL DEFAULT 0,
        rating_count int NOT NULL DEFAULT 0,
        block_reason varchar(300),
        tsv tsvector GENERATED ALWAYS AS (
          setweight(to_tsvector('simple', coalesce(name, '')), 'A') || setweight(to_tsvector('simple', coalesce(description, '')), 'C')
        ) STORED,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(`CREATE INDEX ix_products_store ON products (store_id)`);
    await q.query(`CREATE INDEX ix_products_category ON products (category_id) WHERE status = 'ACTIVE'`);
    await q.query(`CREATE INDEX ix_products_tsv ON products USING gin (tsv)`);

    // Every product has at least one variant; stock and price live on the variant.
    await q.query(`
      CREATE TABLE product_variants (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        name varchar(80) NOT NULL,
        sku varchar(60),
        price int NOT NULL CHECK (price >= 100),
        stock int NOT NULL CHECK (stock >= 0),
        position int NOT NULL DEFAULT 0,
        active boolean NOT NULL DEFAULT true
      )`);
    await q.query(`CREATE INDEX ix_variants_product ON product_variants (product_id)`);

    await q.query(`
      CREATE TABLE product_images (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        url text NOT NULL,
        storage_path varchar(255),
        credit varchar(300),
        credit_url text,
        position int NOT NULL DEFAULT 0
      )`);
    await q.query(`CREATE INDEX ix_images_product ON product_images (product_id, position)`);

    await q.query(`
      CREATE TABLE addresses (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        label varchar(40) NOT NULL,
        recipient varchar(120) NOT NULL,
        phone varchar(20) NOT NULL,
        province varchar(60) NOT NULL,
        city varchar(80) NOT NULL,
        district varchar(80) NOT NULL,
        postal_code varchar(10) NOT NULL,
        street varchar(300) NOT NULL,
        is_default boolean NOT NULL DEFAULT false,
        created_at timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(`CREATE UNIQUE INDEX uq_addresses_default ON addresses (user_id) WHERE is_default`);

    await q.query(`
      CREATE TABLE cart_items (
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        variant_id uuid NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
        quantity int NOT NULL CHECK (quantity BETWEEN 1 AND 999),
        selected boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, variant_id)
      )`);

    await q.query(`
      CREATE TABLE vouchers (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        code varchar(30) NOT NULL UNIQUE,
        description varchar(200) NOT NULL,
        type voucher_type NOT NULL,
        value int NOT NULL CHECK (value > 0),
        max_discount int,
        min_spend int NOT NULL DEFAULT 0,
        quota int,
        used int NOT NULL DEFAULT 0,
        per_user_limit int NOT NULL DEFAULT 1,
        starts_at timestamptz NOT NULL DEFAULT now(),
        ends_at timestamptz NOT NULL,
        active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(),
        CHECK (type <> 'PERCENT' OR value <= 100),
        CHECK (quota IS NULL OR used <= quota)
      )`);

    await q.query(`
      CREATE TABLE flash_sales (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name varchar(80) NOT NULL,
        starts_at timestamptz NOT NULL,
        ends_at timestamptz NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        CHECK (ends_at > starts_at)
      )`);
    // "sold <= quota" is enforced by the database, so a flash sale can never oversell.
    await q.query(`
      CREATE TABLE flash_sale_items (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        flash_sale_id uuid NOT NULL REFERENCES flash_sales(id) ON DELETE CASCADE,
        variant_id uuid NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
        sale_price int NOT NULL CHECK (sale_price >= 100),
        quota int NOT NULL CHECK (quota > 0),
        sold int NOT NULL DEFAULT 0,
        UNIQUE (flash_sale_id, variant_id),
        CHECK (sold >= 0 AND sold <= quota)
      )`);

    // One payment covers one checkout; it can contain orders from several stores.
    await q.query(`
      CREATE TABLE payments (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        code varchar(40) NOT NULL UNIQUE,
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        status payment_status NOT NULL DEFAULT 'PENDING',
        gateway varchar(20) NOT NULL,
        method varchar(40),
        subtotal int NOT NULL,
        shipping_total int NOT NULL,
        discount int NOT NULL DEFAULT 0,
        total int NOT NULL,
        voucher_id uuid REFERENCES vouchers(id),
        snap_token varchar(100),
        redirect_url text,
        gateway_payload jsonb,
        expires_at timestamptz NOT NULL,
        paid_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(`CREATE INDEX ix_payments_pending ON payments (expires_at) WHERE status = 'PENDING'`);
    await q.query(`CREATE INDEX ix_payments_user ON payments (user_id, created_at DESC)`);

    await q.query(`
      CREATE TABLE voucher_usages (
        voucher_id uuid NOT NULL REFERENCES vouchers(id) ON DELETE CASCADE,
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        payment_id uuid NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
        created_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (voucher_id, payment_id)
      )`);

    await q.query(`
      CREATE TABLE orders (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        code varchar(40) NOT NULL UNIQUE,
        payment_id uuid NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
        buyer_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
        status order_status NOT NULL DEFAULT 'AWAITING_PAYMENT',
        subtotal int NOT NULL,
        shipping_cost int NOT NULL,
        discount int NOT NULL DEFAULT 0,
        total int NOT NULL,
        courier_service varchar(20) NOT NULL,
        courier_label varchar(60) NOT NULL,
        tracking_number varchar(60),
        address jsonb NOT NULL,
        note varchar(300),
        cancel_reason varchar(300),
        created_at timestamptz NOT NULL DEFAULT now(),
        paid_at timestamptz,
        shipped_at timestamptz,
        completed_at timestamptz,
        cancelled_at timestamptz
      )`);
    await q.query(`CREATE INDEX ix_orders_buyer ON orders (buyer_id, created_at DESC)`);
    await q.query(`CREATE INDEX ix_orders_store ON orders (store_id, status, created_at DESC)`);
    await q.query(`CREATE INDEX ix_orders_payment ON orders (payment_id)`);

    // Name, variant and price are copied at checkout so later edits never change past orders.
    await q.query(`
      CREATE TABLE order_items (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        product_id uuid REFERENCES products(id) ON DELETE SET NULL,
        variant_id uuid REFERENCES product_variants(id) ON DELETE SET NULL,
        flash_sale_item_id uuid REFERENCES flash_sale_items(id) ON DELETE SET NULL,
        product_name varchar(140) NOT NULL,
        variant_name varchar(80) NOT NULL,
        image_url text,
        price int NOT NULL,
        original_price int NOT NULL,
        quantity int NOT NULL CHECK (quantity > 0)
      )`);
    await q.query(`CREATE INDEX ix_order_items_order ON order_items (order_id)`);

    await q.query(`
      CREATE TABLE order_events (
        id bigserial PRIMARY KEY,
        order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        status order_status NOT NULL,
        note varchar(300),
        created_at timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(`CREATE INDEX ix_order_events_order ON order_events (order_id, id)`);

    await q.query(`
      CREATE TABLE reviews (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        order_item_id uuid NOT NULL UNIQUE REFERENCES order_items(id) ON DELETE CASCADE,
        product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
        body varchar(1000),
        seller_reply varchar(1000),
        replied_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(`CREATE INDEX ix_reviews_product ON reviews (product_id, created_at DESC)`);
  }

  async down(q: QueryRunner): Promise<void> {
    for (const table of [
      "reviews",
      "order_events",
      "order_items",
      "orders",
      "voucher_usages",
      "payments",
      "flash_sale_items",
      "flash_sales",
      "vouchers",
      "cart_items",
      "addresses",
      "product_images",
      "product_variants",
      "products",
      "categories",
      "stores",
      "users",
    ]) {
      await q.query(`DROP TABLE IF EXISTS ${table}`);
    }
    for (const type of ["order_status", "payment_status", "voucher_type", "product_status", "store_status", "user_role"]) {
      await q.query(`DROP TYPE IF EXISTS ${type}`);
    }
  }
}
