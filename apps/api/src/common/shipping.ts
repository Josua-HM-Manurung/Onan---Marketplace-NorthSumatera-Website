/**
 * Shipping rates. Onan has no courier contract, so rates come from a simple zone table:
 * the farther the destination from the store, the higher the price per kilogram.
 * Swap `quoteShipping` for a real courier API (e.g. RajaOngkir) without touching checkout.
 */

export const PROVINCES = [
  "Aceh", "Sumatera Utara", "Sumatera Barat", "Riau", "Kepulauan Riau", "Jambi", "Bengkulu", "Sumatera Selatan",
  "Kepulauan Bangka Belitung", "Lampung", "Banten", "DKI Jakarta", "Jawa Barat", "Jawa Tengah", "DI Yogyakarta",
  "Jawa Timur", "Bali", "Nusa Tenggara Barat", "Nusa Tenggara Timur", "Kalimantan Barat", "Kalimantan Tengah",
  "Kalimantan Selatan", "Kalimantan Timur", "Kalimantan Utara", "Sulawesi Utara", "Gorontalo", "Sulawesi Tengah",
  "Sulawesi Barat", "Sulawesi Selatan", "Sulawesi Tenggara", "Maluku", "Maluku Utara", "Papua", "Papua Barat",
  "Papua Barat Daya", "Papua Tengah", "Papua Pegunungan", "Papua Selatan",
] as const;

type Island = "sumatera" | "jawa-bali" | "nusa-tenggara" | "kalimantan" | "sulawesi" | "maluku-papua";

function islandOf(province: string): Island {
  const p = province.toLowerCase();
  if (/aceh|sumatera|riau|jambi|bengkulu|bangka|lampung/.test(p)) return "sumatera";
  if (/jawa|jakarta|banten|yogyakarta|bali/.test(p)) return "jawa-bali";
  if (/nusa tenggara/.test(p)) return "nusa-tenggara";
  if (/kalimantan/.test(p)) return "kalimantan";
  if (/sulawesi|gorontalo/.test(p)) return "sulawesi";
  return "maluku-papua";
}

const normalize = (text: string) => text.toLowerCase().replace(/^(kota|kabupaten|kab\.?)\s+/, "").replace(/\s+/g, " ").trim();

/** 0 same city · 1 same province · 2 same island · 3 other island · 4 remote (Maluku, Papua, NTT). */
export function zoneOf(origin: { province: string; city: string }, destination: { province: string; city: string }): number {
  if (origin.province === destination.province) return normalize(origin.city) === normalize(destination.city) ? 0 : 1;
  const destIsland = islandOf(destination.province);
  if (islandOf(origin.province) === destIsland) return 2;
  if (destIsland === "maluku-papua" || /nusa tenggara timur/i.test(destination.province)) return 4;
  return 3;
}

const PER_KG = [8_000, 11_000, 16_000, 26_000, 42_000];
const DAYS: [number, number][] = [
  [1, 2],
  [2, 3],
  [2, 4],
  [3, 6],
  [5, 9],
];

export type ShippingService = { code: "HEMAT" | "REGULER" | "KILAT"; label: string; cost: number; etd: string };

/** Rounded up to whole kilograms (minimum 1 kg), like most Indonesian couriers. */
export const billableKg = (grams: number) => Math.max(1, Math.ceil(grams / 1000));

export function quoteShipping(
  origin: { province: string; city: string },
  destination: { province: string; city: string },
  weightGrams: number,
): ShippingService[] {
  const zone = zoneOf(origin, destination);
  const kg = billableKg(weightGrams);
  const base = PER_KG[zone] * kg;
  const [min, max] = DAYS[zone];
  const round = (value: number) => Math.round(value / 500) * 500;
  return [
    { code: "HEMAT", label: "Hemat", cost: round(base * 0.8), etd: `${min + 2}–${max + 3} hari` },
    { code: "REGULER", label: "Reguler", cost: round(base), etd: `${min}–${max} hari` },
    { code: "KILAT", label: "Kilat", cost: round(base * 1.7 + 4_000), etd: zone === 0 ? "Hari ini" : `${Math.max(1, min - 1)}–${Math.max(1, max - 1)} hari` },
  ];
}
