import { describe, expect, it } from "vitest";
import { countdown, discountPercent, formatDateTime, relativeTime, rupiah, rupiahShort, soldLabel, weightLabel } from "@/lib/format";

describe("format", () => {
  it("formats rupiah with Indonesian thousand separators", () => {
    expect(rupiah(1250000)).toBe("Rp1.250.000");
    expect(rupiah(499.6)).toBe("Rp500");
  });

  it("compacts amounts for charts", () => {
    expect(rupiahShort(950_000)).toBe("950 rb");
    expect(rupiahShort(1_250_000)).toBe("1,3 jt");
    expect(rupiahShort(2_000_000)).toBe("2 jt");
    expect(rupiahShort(1_500_000_000)).toBe("1,5 M");
  });

  it("labels sold counts and weights", () => {
    expect(soldLabel(320)).toBe("320 terjual");
    expect(soldLabel(1200)).toBe("1,2 rb terjual");
    expect(weightLabel(250)).toBe("250 g");
    expect(weightLabel(1500)).toBe("1,5 kg");
  });

  it("shows dates in Jakarta time", () => {
    expect(formatDateTime("2026-12-08T03:10:00Z")).toBe("8 Des 2026, 10:10");
  });

  it("counts down and computes discounts", () => {
    expect(countdown(26 * 3600_000 + 61_000)).toBe("26:01:01");
    expect(countdown(-5)).toBe("00:00:00");
    expect(discountPercent(95000, 76000)).toBe(20);
  });

  it("describes relative time", () => {
    const now = new Date("2026-12-08T12:00:00Z");
    expect(relativeTime("2026-12-08T11:59:40Z", now)).toBe("baru saja");
    expect(relativeTime("2026-12-08T09:00:00Z", now)).toBe("3 jam lalu");
    expect(relativeTime("2026-12-05T12:00:00Z", now)).toBe("3 hari lalu");
  });
});
