"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { send } from "@/lib/client";
import { discountPercent, rupiah } from "@/lib/format";
import type { Variant } from "@/lib/types";
import { Countdown } from "./countdown";
import { BoltIcon, CartIcon, CheckIcon, MinusIcon, PlusIcon } from "./icons";

export function BuyBox({ slug, variants, loggedIn, ownStore }: { slug: string; variants: Variant[]; loggedIn: boolean; ownStore: boolean }) {
  const router = useRouter();
  const firstAvailable = variants.find((v) => v.stock > 0) ?? variants[0];
  const [variantId, setVariantId] = useState(firstAvailable?.id);
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState<"cart" | "buy" | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const variant = variants.find((v) => v.id === variantId) ?? firstAvailable;
  if (!variant) return null;

  const flashLeft = variant.flashQuota !== null && variant.flashSold !== null ? variant.flashQuota - variant.flashSold : 0;
  const flash = variant.flashPrice !== null && quantity <= flashLeft;
  const price = flash ? variant.flashPrice! : variant.price;
  const soldOut = variant.stock === 0;

  async function act(kind: "cart" | "buy") {
    if (!loggedIn) {
      router.push(`/masuk?lanjut=${encodeURIComponent(`/produk/${slug}`)}`);
      return;
    }
    setBusy(kind);
    setMessage(null);
    try {
      if (kind === "cart") {
        await send("/cart", { body: { variantId: variant.id, quantity } });
        setMessage({ tone: "ok", text: "Ditambahkan ke keranjang" });
        router.refresh();
      } else {
        await send("/checkout/buy-now", { body: { variantId: variant.id, quantity } });
        router.push("/checkout");
      }
    } catch (e) {
      setMessage({ tone: "error", text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      {variant.flashPrice !== null && flashLeft > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-y border-gorga-200 py-2.5 text-sm">
          <span className="flex items-center gap-1.5 font-semibold text-gorga-700">
            <BoltIcon className="size-4" /> Flash sale, tinggal {flashLeft} dengan harga ini
          </span>
          <span className="text-ijuk-soft">
            Berakhir dalam <Countdown to={variant.flashEndsAt!} className="font-semibold text-ijuk" />
          </span>
        </div>
      ) : null}

      <div>
        <p className={`price text-[2.25rem] leading-none ${price < variant.price ? "text-gorga-600" : "text-ijuk"}`}>{rupiah(price)}</p>
        {price < variant.price ? (
          <p className="mt-1.5 flex items-center gap-2 text-sm">
            <span className="text-ijuk-muted line-through">{rupiah(variant.price)}</span>
            <span className="font-semibold text-gorga-700">hemat {discountPercent(variant.price, price)}%</span>
          </p>
        ) : null}
        {variant.flashPrice !== null && !flash && flashLeft > 0 ? (
          <p className="mt-1.5 text-sm text-ijuk-soft">Harga flash sale berlaku untuk maksimal {flashLeft} barang.</p>
        ) : null}
      </div>

      {variants.length > 1 || variants[0].name !== "Default" ? (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">
            Pilih varian: <span className="font-normal text-ijuk-soft">{variant.name}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                disabled={v.stock === 0}
                aria-pressed={v.id === variant.id}
                onClick={() => {
                  setVariantId(v.id);
                  setQuantity(1);
                }}
                className={`rounded-full border px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:border-dashed disabled:text-ijuk-muted ${
                  v.id === variant.id ? "border-ijuk bg-ijuk text-white" : "border-abu-200 bg-white hover:border-ijuk"
                }`}
              >
                {v.name}
                {v.flashPrice !== null ? <BoltIcon className={`ml-1 inline size-3.5 ${v.id === variant.id ? "text-gorga-300" : "text-gorga-600"}`} /> : null}
                {v.stock === 0 ? " (habis)" : ""}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      <div className="flex items-center gap-4">
        <div className="flex items-center rounded-full border border-abu-200 bg-white px-1">
          <button type="button" className="p-2.5 disabled:opacity-30" disabled={quantity <= 1} onClick={() => setQuantity((q) => q - 1)} aria-label="Kurangi jumlah">
            <MinusIcon className="size-4" />
          </button>
          <input
            aria-label="Jumlah"
            className="w-12 text-center font-semibold tabular-nums focus:outline-none"
            value={quantity}
            inputMode="numeric"
            onChange={(e) => setQuantity(Math.max(1, Math.min(variant.stock || 1, Number(e.target.value.replace(/\D/g, "")) || 1)))}
          />
          <button type="button" className="p-2.5 disabled:opacity-30" disabled={quantity >= variant.stock} onClick={() => setQuantity((q) => q + 1)} aria-label="Tambah jumlah">
            <PlusIcon className="size-4" />
          </button>
        </div>
        <p className="text-sm text-ijuk-soft">{soldOut ? "Stok habis" : variant.stock <= 5 ? <span className="font-semibold text-gorga-700">Sisa {variant.stock} lagi!</span> : `Stok ${variant.stock}`}</p>
      </div>

      {ownStore ? (
        <p className="rounded-xl bg-abu-100 px-4 py-3 text-sm">
          Ini produk dari tokomu. <Link href="/penjual/produk" className="font-semibold text-gorga-700 hover:underline">Kelola di dashboard penjual</Link>
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className="btn btn-outline py-3" disabled={soldOut || busy !== null} onClick={() => void act("cart")}>
            <CartIcon className="size-5" /> {busy === "cart" ? "Menambahkan…" : "Keranjang"}
          </button>
          <button type="button" className="btn btn-primary py-3" disabled={soldOut || busy !== null} onClick={() => void act("buy")}>
            {busy === "buy" ? "Memproses…" : "Beli sekarang"}
          </button>
        </div>
      )}
      {message ? (
        <p role="status" className={`flex items-center gap-2 text-sm font-medium ${message.tone === "ok" ? "text-hijau-700" : "text-gorga-700"}`}>
          {message.tone === "ok" ? <CheckIcon className="size-4" /> : null}
          {message.text}
          {message.tone === "ok" ? (
            <Link href="/keranjang" className="ml-1 underline">Lihat keranjang</Link>
          ) : null}
        </p>
      ) : null}
      <p className="text-sm text-ijuk-soft">Subtotal: <span className="font-semibold text-ijuk">{rupiah(price * quantity)}</span></p>
    </div>
  );
}
