import { describe, expect, it } from "vitest";
import { outcomeOf, signatureFor, verifySignature } from "../src/modules/payments/midtrans";
import { imageKind } from "../src/modules/seller/seller.service";
import { pickPhoto } from "../src/database/seeds/photos";

describe("Midtrans notifications", () => {
  const serverKey = "SB-Mid-server-test";
  const base = { order_id: "ONAN-20261208-ABC123", status_code: "200", gross_amount: "150000.00", transaction_status: "settlement" };

  it("accepts a correctly signed notification and rejects a tampered one", () => {
    const signed = { ...base, signature_key: signatureFor(base, serverKey) };
    expect(signed.signature_key).toHaveLength(128);
    expect(verifySignature(signed, serverKey)).toBe(true);
    expect(verifySignature({ ...signed, gross_amount: "1.00" }, serverKey)).toBe(false);
    expect(verifySignature({ ...base }, serverKey)).toBe(false);
  });

  it("maps transaction statuses", () => {
    expect(outcomeOf("settlement")).toBe("PAID");
    expect(outcomeOf("capture", "accept")).toBe("PAID");
    expect(outcomeOf("capture", "challenge")).toBe("PENDING");
    expect(outcomeOf("pending")).toBe("PENDING");
    expect(outcomeOf("expire")).toBe("EXPIRED");
    expect(outcomeOf("cancel")).toBe("CANCELLED");
    expect(outcomeOf("deny")).toBe("FAILED");
  });
});

describe("uploads", () => {
  it("recognises images by their bytes, not their name", () => {
    expect(imageKind(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]))).toBe("jpg");
    expect(imageKind(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("png");
    expect(imageKind(Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBP")]))).toBe("webp");
    expect(imageKind(Buffer.from("<svg onload=alert(1)>"))).toBeNull();
  });
});

describe("seed photo picker", () => {
  const page = (title: string, width = 1200, height = 800, mime = "image/jpeg") => ({
    title,
    imageinfo: [{ thumburl: `https://upload.wikimedia.org/${title}`, descriptionurl: "https://commons.wikimedia.org/wiki/x", width, height, mime, extmetadata: { Artist: { value: "<a href='x'>Budi</a>" }, LicenseShortName: { value: "CC BY-SA 4.0" } } }],
  });

  it("skips maps, tiny or odd-shaped images and files already used", () => {
    const used = new Set(["already.jpg"]);
    const photo = pickPhoto([page("File:Peta Toba map.jpg"), page("File:small.jpg", 300, 200), page("File:already.jpg"), page("File:Ulos.jpg")], used);
    expect(photo?.file).toBe("Ulos.jpg");
    expect(photo?.credit).toBe("Foto: Budi (CC BY-SA 4.0), Wikimedia Commons");
    expect(used.has("Ulos.jpg")).toBe(true);
  });
});
