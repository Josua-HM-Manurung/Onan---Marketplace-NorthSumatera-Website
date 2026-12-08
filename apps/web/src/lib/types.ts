export type SessionUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "BUYER" | "ADMIN";
  store: { id: string; name: string; slug: string; status: "ACTIVE" | "SUSPENDED" } | null;
  cartCount: number;
};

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

export type Category = { slug: string; name: string; description: string; productCount: number };

export type FlashItem = ProductCard & { flashItemId: string; salePrice: number; quota: number; sold: number; variantName: string; originalPrice: number };

export type Home = {
  categories: Category[];
  flashSale: { id: string; name: string; endsAt: string; items: FlashItem[] } | null;
  popular: ProductCard[];
  newest: ProductCard[];
  stores: { name: string; slug: string; tagline: string | null; city: string; productCount: number; rating: number; image: string | null }[];
};

export type SearchResult = { items: ProductCard[]; total: number; page: number; pageSize: number; cities?: string[] };

export type Variant = {
  id: string;
  name: string;
  price: number;
  stock: number;
  flashPrice: number | null;
  flashQuota: number | null;
  flashSold: number | null;
  flashEndsAt: string | null;
};

export type Review = {
  id: string;
  rating: number;
  body: string | null;
  sellerReply: string | null;
  repliedAt: string | null;
  createdAt: string;
  buyerName: string;
  variantName: string;
};

export type ProductDetail = {
  id: string;
  name: string;
  slug: string;
  description: string;
  weightGrams: number;
  soldCount: number;
  rating: number;
  ratingCount: number;
  price: number;
  categorySlug: string;
  categoryName: string;
  store: { name: string; slug: string; city: string; province: string; tagline: string | null; createdAt: string; productCount: number };
  variants: Variant[];
  images: { url: string; credit: string | null; creditUrl: string | null }[];
  ratingBreakdown: { rating: number; count: number }[];
  reviews: Review[];
  related: ProductCard[];
};

export type StoreInfo = {
  name: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  city: string;
  province: string;
  createdAt: string;
  productCount: number;
  soldCount: number;
  rating: number;
  ratingCount: number;
};

export type CartItem = {
  variantId: string;
  productName: string;
  productSlug: string;
  variantName: string;
  categorySlug: string;
  image: string | null;
  price: number;
  originalPrice: number;
  flash: boolean;
  quantity: number;
  stock: number;
  selected: boolean;
  problem: string | null;
};

export type Cart = {
  groups: { store: { id: string; name: string; slug: string; city: string }; items: CartItem[] }[];
  subtotal: number;
  selectedCount: number;
  itemCount: number;
};

export type Address = {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  postalCode: string;
  street: string;
  isDefault: boolean;
};

export type ShippingOption = { code: "HEMAT" | "REGULER" | "KILAT"; label: string; cost: number; etd: string };

export type Quote = {
  address: Omit<Address, "isDefault"> | null;
  groups: {
    store: { id: string; name: string; slug: string; city: string };
    items: Omit<CartItem, "selected" | "problem" | "stock">[];
    subtotal: number;
    weightGrams: number;
    shippingOptions: ShippingOption[];
    shipping: ShippingOption | null;
    note: string;
  }[];
  voucher: { code: string; description?: string; discount?: number; error?: string | null } | null;
  subtotal: number;
  shippingTotal: number;
  discount: number;
  total: number;
};

export type Payment = {
  id: string;
  code: string;
  status: "PENDING" | "PAID" | "EXPIRED" | "FAILED" | "CANCELLED";
  gateway: "midtrans" | "simulation";
  method: string | null;
  subtotal: number;
  shippingTotal: number;
  discount: number;
  total: number;
  expiresAt: string;
  paidAt: string | null;
  createdAt: string;
  started: boolean;
  voucherCode: string | null;
  orders: { id: string; code: string; status: string; total: number; storeName: string; itemCount: number }[];
};

export type OrderSummary = {
  id: string;
  code: string;
  status: string;
  total: number;
  subtotal: number;
  shippingCost: number;
  createdAt: string;
  courier: string;
  trackingNumber: string | null;
  paymentId: string;
  paymentStatus: string;
  paymentExpiresAt: string;
  storeName: string;
  storeSlug: string;
  buyerName: string;
  items: { id: string; productName: string; variantName: string; image: string | null; price: number; quantity: number }[];
};

export type OrderList = { orders: OrderSummary[]; counts: Record<string, number> };

export type OrderDetail = {
  id: string;
  code: string;
  status: string;
  subtotal: number;
  shippingCost: number;
  discount: number;
  total: number;
  courierService: string;
  courier: string;
  trackingNumber: string | null;
  address: { label: string; recipient: string; phone: string; province: string; city: string; district: string; postalCode: string; street: string };
  note: string | null;
  cancelReason: string | null;
  createdAt: string;
  paidAt: string | null;
  shippedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  paymentId: string;
  paymentStatus: string;
  paymentMethod: string | null;
  paymentExpiresAt: string;
  store: { name: string; slug: string; city: string };
  buyer: { name: string; email: string; phone: string | null };
  items: {
    id: string;
    productName: string;
    variantName: string;
    image: string | null;
    price: number;
    originalPrice: number;
    quantity: number;
    flash: boolean;
    productSlug: string | null;
    categorySlug: string | null;
    review: { rating: number; body: string | null; sellerReply: string | null } | null;
  }[];
  events: { status: string; note: string | null; createdAt: string }[];
};

export type SellerDashboard = {
  store: { id: string; name: string; slug: string; status: string };
  totals: { revenue30d: number; orders30d: number; toProcess: number; toShip: number; activeProducts: number; rating: number };
  daily: { day: string; revenue: number; orders: number }[];
  statusCounts: { status: string; count: number }[];
  topProducts: { name: string; quantity: number; revenue: number }[];
  lowStock: { productId: string; productName: string; variantName: string; stock: number }[];
  recentReviews: { id: string; rating: number; body: string | null; createdAt: string; productName: string; replied: boolean }[];
};

export type SellerProduct = {
  id: string;
  name: string;
  slug: string;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED" | "BLOCKED";
  price: number;
  soldCount: number;
  rating: number;
  blockReason: string | null;
  categoryName: string;
  categorySlug: string;
  updatedAt: string;
  image: string | null;
  stock: number;
  variantCount: number;
};

export type SellerProductDetail = {
  id: string;
  name: string;
  slug: string;
  description: string;
  weightGrams: number;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED" | "BLOCKED";
  blockReason: string | null;
  categorySlug: string;
  variants: { id: string; name: string; sku: string | null; price: number; stock: number }[];
  images: { id: string; url: string; credit: string | null }[];
};

export type SellerStore = { id: string; name: string; slug: string; tagline: string | null; description: string | null; province: string; city: string; status: string; createdAt: string };

export type SellerReview = Review & { productName: string; productSlug: string };

export type AdminOverview = {
  totals: { gmv30d: number; orders30d: number; users: number; stores: number; products: number; pendingPayments: number };
  daily: { day: string; gmv: number; orders: number }[];
  topStores: { name: string; slug: string; gmv: number; orders: number }[];
};
export type AdminStore = { id: string; name: string; slug: string; city: string; province: string; status: string; createdAt: string; ownerName: string; ownerEmail: string; productCount: number; orderCount: number };
export type AdminProduct = { id: string; name: string; slug: string; status: string; price: number; blockReason: string | null; storeName: string; image: string | null; categorySlug: string };
export type AdminVoucher = {
  id: string;
  code: string;
  description: string;
  type: "PERCENT" | "FIXED";
  value: number;
  maxDiscount: number | null;
  minSpend: number;
  quota: number | null;
  used: number;
  perUserLimit: number;
  startsAt: string;
  endsAt: string;
  active: boolean;
};
export type AdminFlashSale = {
  id: string;
  name: string;
  startsAt: string;
  endsAt: string;
  state: "upcoming" | "live" | "ended";
  items: { productName: string; variantName: string; salePrice: number; originalPrice: number; quota: number; sold: number }[] | null;
};
export type AdminVariant = { id: string; variantName: string; price: number; stock: number; productName: string; storeName: string };
