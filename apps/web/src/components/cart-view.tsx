"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { send } from "@/lib/client";
import { rupiah } from "@/lib/format";
import type { Cart } from "@/lib/types";
import { BoltIcon, MinusIcon, PlusIcon, StoreIcon, TrashIcon } from "./icons";
import { ProductImage } from "./product-image";

export function CartView({ initial }: { initial: Cart }) {
  const router = useRouter();
  const [cart, setCart] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(path: string, init: Parameters<typeof send>[1]) {
    setBusy(true);
    setError(null);
    try {
      setCart(await send<Cart>(path, init));
      router.refresh(); // header badge
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const items = cart.groups.flatMap((g) => g.items);
  const allSelected = items.length > 0 && items.every((i) => i.selected || i.problem);
  const blocked = items.some((i) => i.selected && i.problem);

  if (!items.length) {
    return (
      <div className="rounded-2xl bg-abu-50 p-12 text-center">
        <p className="text-xl font-bold">Keranjangmu masih kosong</p>
        <p className="mt-2 text-ijuk-soft">Yuk, cari ulos, kopi, atau oleh-oleh khas Sumatera Utara.</p>
        <Link href="/" className="btn btn-primary mt-6">Mulai belanja</Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="space-y-4">
        <label className="flex items-center gap-3 rounded-xl bg-abu-50 px-4 py-3 font-semibold">
          <input type="checkbox" className="size-5 accent-gorga-600" checked={allSelected} disabled={busy} onChange={(e) => void run("/cart/select", { body: { selected: e.target.checked } })} />
          Pilih semua ({cart.itemCount})
        </label>
        {cart.groups.map((group) => {
          const groupSelected = group.items.every((i) => i.selected || i.problem);
          return (
            <section key={group.store.id} className="overflow-hidden rounded-xl bg-abu-50" aria-label={`Produk dari ${group.store.name}`}>
              <header className="flex items-center gap-3 border-b border-abu-100 px-4 py-3">
                <input type="checkbox" className="size-5 accent-gorga-600" aria-label={`Pilih semua dari ${group.store.name}`} checked={groupSelected} disabled={busy} onChange={(e) => void run("/cart/select", { body: { selected: e.target.checked, storeId: group.store.id } })} />
                <StoreIcon className="size-5 text-ijuk-soft" />
                <Link href={`/toko/${group.store.slug}`} className="font-bold hover:underline">{group.store.name}</Link>
                <span className="text-sm text-ijuk-muted">{group.store.city}</span>
              </header>
              <ul className="divide-y divide-abu-100">
                {group.items.map((item) => (
                  <li key={item.variantId} className={`flex gap-3 px-4 py-4 ${item.problem ? "bg-abu-50" : ""}`}>
                    <input
                      type="checkbox"
                      className="mt-7 size-5 shrink-0 accent-gorga-600"
                      aria-label={`Pilih ${item.productName}`}
                      checked={item.selected && !item.problem}
                      disabled={busy || Boolean(item.problem)}
                      onChange={(e) => void run(`/cart/${item.variantId}`, { method: "PATCH", body: { selected: e.target.checked } })}
                    />
                    <Link href={`/produk/${item.productSlug}`} className="size-20 shrink-0 overflow-hidden rounded-lg bg-abu-100">
                      <ProductImage src={item.image} alt={item.productName} category={item.categorySlug} />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link href={`/produk/${item.productSlug}`} className="line-clamp-2 font-medium hover:underline">{item.productName}</Link>
                      <p className="text-sm text-ijuk-muted">{item.variantName}</p>
                      {item.problem ? <p className="mt-1 text-sm font-semibold text-gorga-700">{item.problem}</p> : null}
                      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
                        <p>
                          <span className="price text-lg">{rupiah(item.price)}</span>
                          {item.flash ? (
                            <span className="ml-2 inline-flex items-center gap-0.5 rounded bg-gorga-50 px-1.5 text-xs font-bold text-gorga-700">
                              <BoltIcon className="size-3" /> Flash sale
                            </span>
                          ) : null}
                          {item.price < item.originalPrice ? <span className="ml-2 text-sm text-ijuk-muted line-through">{rupiah(item.originalPrice)}</span> : null}
                        </p>
                        <div className="flex items-center gap-2">
                          <button type="button" className="rounded-lg p-2 text-ijuk-muted hover:bg-gorga-50 hover:text-gorga-700" aria-label={`Hapus ${item.productName}`} disabled={busy} onClick={() => void run(`/cart/${item.variantId}`, { method: "DELETE" })}>
                            <TrashIcon className="size-5" />
                          </button>
                          <div className="flex items-center rounded-lg border border-abu-200">
                            <button type="button" className="p-2 disabled:opacity-30" aria-label="Kurangi" disabled={busy || item.quantity <= 1} onClick={() => void run(`/cart/${item.variantId}`, { method: "PATCH", body: { quantity: item.quantity - 1 } })}>
                              <MinusIcon className="size-4" />
                            </button>
                            <span className="w-8 text-center font-semibold tabular-nums">{item.quantity}</span>
                            <button type="button" className="p-2 disabled:opacity-30" aria-label="Tambah" disabled={busy || item.quantity >= item.stock} onClick={() => void run(`/cart/${item.variantId}`, { method: "PATCH", body: { quantity: item.quantity + 1 } })}>
                              <PlusIcon className="size-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="panel">
          <h2 className="text-lg font-bold">Ringkasan belanja</h2>
          <p className="mt-4 flex justify-between text-ijuk-soft">
            Total ({cart.selectedCount} barang) <span className="price text-xl text-ijuk">{rupiah(cart.subtotal)}</span>
          </p>
          <p className="mt-1 text-xs text-ijuk-muted">Ongkir dan voucher dihitung di halaman berikutnya.</p>
          {error ? <p role="alert" className="mt-3 text-sm text-gorga-700">{error}</p> : null}
          {blocked ? <p className="mt-3 text-sm text-gorga-700">Hapus atau batalkan pilihan produk yang tidak tersedia.</p> : null}
          <Link
            href="/checkout"
            aria-disabled={!cart.selectedCount || blocked}
            className={`btn btn-primary mt-4 w-full py-3 ${!cart.selectedCount || blocked ? "pointer-events-none opacity-50" : ""}`}
          >
            Lanjut ke checkout
          </Link>
        </div>
      </aside>
    </div>
  );
}
