export const SITE_NAME = "Onan";
export const SESSION_COOKIE = "onan_session";
export const API_URL = process.env.API_URL ?? "http://localhost:4000/api";

export const ORDER_STATUS: Record<string, { label: string; tone: string }> = {
  AWAITING_PAYMENT: { label: "Menunggu pembayaran", tone: "bg-gorga-50 text-gorga-700" },
  PAID: { label: "Dibayar", tone: "bg-abu-100 text-ijuk" },
  PROCESSING: { label: "Dikemas", tone: "bg-abu-100 text-ijuk" },
  SHIPPED: { label: "Dikirim", tone: "bg-ijuk text-white" },
  COMPLETED: { label: "Selesai", tone: "bg-white text-ijuk shadow-[inset_0_0_0_1px_var(--color-ijuk)]" },
  CANCELLED: { label: "Dibatalkan", tone: "bg-abu-50 text-ijuk-muted" },
};

export const ORDER_TABS = [
  { value: "", label: "Semua" },
  { value: "belum-bayar", label: "Belum bayar", statuses: ["AWAITING_PAYMENT"] },
  { value: "diproses", label: "Diproses", statuses: ["PAID", "PROCESSING"] },
  { value: "dikirim", label: "Dikirim", statuses: ["SHIPPED"] },
  { value: "selesai", label: "Selesai", statuses: ["COMPLETED"] },
  { value: "dibatalkan", label: "Dibatalkan", statuses: ["CANCELLED"] },
];

export const PROVINCES = [
  "Aceh", "Sumatera Utara", "Sumatera Barat", "Riau", "Kepulauan Riau", "Jambi", "Bengkulu", "Sumatera Selatan",
  "Kepulauan Bangka Belitung", "Lampung", "Banten", "DKI Jakarta", "Jawa Barat", "Jawa Tengah", "DI Yogyakarta",
  "Jawa Timur", "Bali", "Nusa Tenggara Barat", "Nusa Tenggara Timur", "Kalimantan Barat", "Kalimantan Tengah",
  "Kalimantan Selatan", "Kalimantan Timur", "Kalimantan Utara", "Sulawesi Utara", "Gorontalo", "Sulawesi Tengah",
  "Sulawesi Barat", "Sulawesi Selatan", "Sulawesi Tenggara", "Maluku", "Maluku Utara", "Papua", "Papua Barat",
  "Papua Barat Daya", "Papua Tengah", "Papua Pegunungan", "Papua Selatan",
];
