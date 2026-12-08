const TZ = "Asia/Jakarta";
const dateFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
const dateTimeFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TZ });
const shortDate = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: TZ });

/** Rp1.250.000 */
export const rupiah = (value: number) => `Rp${Math.round(value).toLocaleString("id-ID")}`;

/** Compact for charts and badges: 1,2 jt, 950 rb. */
export function rupiahShort(value: number) {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1).replace(".", ",").replace(",0", "")} M`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(".", ",").replace(",0", "")} jt`;
  if (value >= 1_000) return `${Math.round(value / 1_000)} rb`;
  return String(value);
}

/** "320 terjual", "1,2 rb terjual" */
export function soldLabel(count: number) {
  if (count >= 1000) return `${(count / 1000).toFixed(1).replace(".", ",").replace(",0", "")} rb terjual`;
  return `${count} terjual`;
}

export const formatDate = (value: string | Date) => dateFormat.format(new Date(value));
export const formatDateTime = (value: string | Date) => dateTimeFormat.format(new Date(value)).replace(/\./g, ":");
export const formatShortDate = (value: string | Date) => shortDate.format(new Date(value));

export const discountPercent = (original: number, price: number) => Math.round((1 - price / original) * 100);

/** "02:14:09" from milliseconds; days are folded into hours. */
export function countdown(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

export function relativeTime(value: string, now = new Date()) {
  const minutes = Math.round((now.getTime() - new Date(value).getTime()) / 60_000);
  if (minutes < 1) return "baru saja";
  if (minutes < 60) return `${minutes} menit lalu`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} hari lalu`;
  return formatDate(value);
}

export const weightLabel = (grams: number) => (grams >= 1000 ? `${(grams / 1000).toString().replace(".", ",")} kg` : `${grams} g`);
