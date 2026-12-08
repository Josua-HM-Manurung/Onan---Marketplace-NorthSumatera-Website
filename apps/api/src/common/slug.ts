import { randomBytes } from "node:crypto";

export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Readable, unique-enough suffix: "ulos-ragi-hotang-k3f9". */
export const slugWithSuffix = (text: string) => `${slugify(text) || "produk"}-${randomBytes(3).toString("hex").slice(0, 4)}`;

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function randomCode(length: number) {
  const bytes = randomBytes(length);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

/** Payment code, also used as the Midtrans order_id: ONAN-20261208-7KQ2M9. */
export function paymentCode(now = new Date()) {
  return `ONAN-${now.toISOString().slice(0, 10).replace(/-/g, "")}-${randomCode(6)}`;
}

/** Invoice number per store order: INV/20261208/RTH/4F7K2. */
export function orderCode(storeSlug: string, now = new Date()) {
  const initials = storeSlug
    .split("-")
    .map((part) => part[0])
    .join("")
    .slice(0, 3)
    .toUpperCase();
  return `INV/${now.toISOString().slice(0, 10).replace(/-/g, "")}/${initials || "ONN"}/${randomCode(5)}`;
}
