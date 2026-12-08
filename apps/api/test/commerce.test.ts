import { describe, expect, it } from "vitest";
import { allocate, voucherDiscount } from "../src/common/pricing";
import { billableKg, quoteShipping, zoneOf } from "../src/common/shipping";
import { orderCode, paymentCode, slugify } from "../src/common/slug";
import { effectivePrice, unavailableReason, type Line } from "../src/modules/cart/cart.service";
import { searchQuery } from "../src/modules/catalog/catalog.service";

describe("shipping", () => {
  const medan = { province: "Sumatera Utara", city: "Medan" };

  it("puts destinations in distance zones", () => {
    expect(zoneOf(medan, { province: "Sumatera Utara", city: "Kota Medan" })).toBe(0);
    expect(zoneOf(medan, { province: "Sumatera Utara", city: "Toba" })).toBe(1);
    expect(zoneOf(medan, { province: "Riau", city: "Pekanbaru" })).toBe(2);
    expect(zoneOf(medan, { province: "DKI Jakarta", city: "Jakarta Selatan" })).toBe(3);
    expect(zoneOf(medan, { province: "Papua", city: "Jayapura" })).toBe(4);
  });

  it("rounds weight up to whole kilograms", () => {
    expect([billableKg(1), billableKg(1000), billableKg(1001), billableKg(2500)]).toEqual([1, 1, 2, 3]);
  });

  it("offers Hemat < Reguler < Kilat, all rounded to Rp500", () => {
    const [hemat, reguler, kilat] = quoteShipping(medan, { province: "DKI Jakarta", city: "Jakarta Selatan" }, 1500);
    expect(reguler.cost).toBe(52_000);
    expect(hemat.cost).toBeLessThan(reguler.cost);
    expect(kilat.cost).toBeGreaterThan(reguler.cost);
    for (const option of [hemat, reguler, kilat]) expect(option.cost % 500).toBe(0);
  });
});

describe("vouchers", () => {
  it("applies percent with a cap and respects the minimum spend", () => {
    const rule = { type: "PERCENT" as const, value: 10, max_discount: 30_000, min_spend: 100_000 };
    expect(voucherDiscount(rule, 99_000)).toBe(0);
    expect(voucherDiscount(rule, 150_000)).toBe(15_000);
    expect(voucherDiscount(rule, 900_000)).toBe(30_000);
  });

  it("never discounts more than the subtotal", () => {
    expect(voucherDiscount({ type: "FIXED", value: 50_000, max_discount: null, min_spend: 0 }, 20_000)).toBe(20_000);
  });

  it("splits a discount across stores so the parts add up exactly", () => {
    const parts = allocate(10_001, [100_000, 50_000, 50_000]);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(10_001);
    expect(parts).toEqual([5_001, 2_500, 2_500]);
    expect(allocate(0, [1, 2])).toEqual([0, 0]);
  });
});

const line = (overrides: Partial<Line> = {}): Line =>
  ({
    variantId: "v",
    variantName: "Default",
    originalPrice: 100_000,
    stock: 5,
    active: true,
    productStatus: "ACTIVE",
    storeStatus: "ACTIVE",
    storeOwnerId: "seller",
    flashPrice: null,
    flashRemaining: null,
    ...overrides,
  }) as Line;

describe("cart rules", () => {
  it("explains why an item cannot be bought", () => {
    expect(unavailableReason(line(), 2, "buyer")).toBeNull();
    expect(unavailableReason(line(), 2, "seller")).toBe("Produk dari tokomu sendiri");
    expect(unavailableReason(line({ stock: 0 }), 1, "buyer")).toBe("Stok habis");
    expect(unavailableReason(line({ stock: 3 }), 4, "buyer")).toBe("Stok tersisa 3");
    expect(unavailableReason(line({ storeStatus: "SUSPENDED" }), 1, "buyer")).toBe("Produk tidak lagi dijual");
  });

  it("uses the flash price only while the whole quantity fits the remaining quota", () => {
    const flash = line({ flashPrice: 70_000, flashRemaining: 2 });
    expect(effectivePrice(flash, 2)).toEqual({ price: 70_000, flash: true });
    expect(effectivePrice(flash, 3)).toEqual({ price: 100_000, flash: false });
  });
});

describe("codes and search", () => {
  it("creates readable slugs and codes", () => {
    expect(slugify("Ulos Ragi Hotang — Tenun Tangan!")).toBe("ulos-ragi-hotang-tenun-tangan");
    expect(paymentCode(new Date("2026-12-08T03:00:00Z"))).toMatch(/^ONAN-20261208-[A-Z2-9]{6}$/);
    expect(orderCode("rumah-tenun-horas", new Date("2026-12-08T03:00:00Z"))).toMatch(/^INV\/20261208\/RTH\/[A-Z2-9]{5}$/);
  });

  it("turns search text into a prefix query and ignores symbols", () => {
    expect(searchQuery("Kopi  arab!")).toBe("kopi:* & arab:*");
    expect(searchQuery("!!")).toBeNull();
  });
});
