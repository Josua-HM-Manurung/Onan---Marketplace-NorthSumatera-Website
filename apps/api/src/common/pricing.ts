/** Voucher maths and splitting a checkout discount across stores, kept pure for testing. */

export type VoucherRule = {
  type: "PERCENT" | "FIXED";
  value: number;
  max_discount: number | null;
  min_spend: number;
};

/** Discount on the product subtotal (shipping is never discounted). Returns 0 below the minimum spend. */
export function voucherDiscount(rule: VoucherRule, subtotal: number): number {
  if (subtotal < rule.min_spend) return 0;
  const raw = rule.type === "PERCENT" ? Math.floor((subtotal * rule.value) / 100) : rule.value;
  const capped = rule.max_discount ? Math.min(raw, rule.max_discount) : raw;
  return Math.min(capped, subtotal);
}

/**
 * Splits a discount across orders in proportion to their subtotals; the remainder from rounding
 * goes to the largest order so the parts always add up exactly.
 */
export function allocate(discount: number, subtotals: number[]): number[] {
  const total = subtotals.reduce((sum, value) => sum + value, 0);
  if (!discount || !total) return subtotals.map(() => 0);
  const parts = subtotals.map((value) => Math.floor((discount * value) / total));
  const remainder = discount - parts.reduce((sum, value) => sum + value, 0);
  const largest = subtotals.indexOf(Math.max(...subtotals));
  parts[largest] += remainder;
  return parts;
}

export const rupiah = (value: number) => `Rp${value.toLocaleString("id-ID")}`;
