"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { send } from "@/lib/client";
import { rupiah, weightLabel } from "@/lib/format";
import type { Address, Quote } from "@/lib/types";
import { AddressForm } from "./address-form";
import { BoltIcon, PinIcon, StoreIcon, TicketIcon, TruckIcon } from "./icons";
import { ProductImage } from "./product-image";

export function CheckoutView({ initialQuote, addresses: initialAddresses }: { initialQuote: Quote; addresses: Address[] }) {
  const router = useRouter();
  const [quote, setQuote] = useState(initialQuote);
  const [addresses, setAddresses] = useState(initialAddresses);
  const [addressId, setAddressId] = useState(initialQuote.address?.id ?? null);
  const [shipping, setShipping] = useState<Record<string, string>>(() =>
    Object.fromEntries(initialQuote.groups.map((g) => [g.store.id, g.shipping?.code ?? "REGULER"])),
  );
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [voucherInput, setVoucherInput] = useState("");
  const [voucherCode, setVoucherCode] = useState<string | undefined>(undefined);
  const [showAddressForm, setShowAddressForm] = useState(initialAddresses.length === 0);
  const [changingAddress, setChangingAddress] = useState(false);
  const [loading, setLoading] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    let cancelled = false;
    setLoading(true);
    send<Quote>("/checkout/quote", { body: { addressId: addressId ?? undefined, shipping, voucherCode } })
      .then((next) => !cancelled && (setQuote(next), setError(null)))
      .catch((e) => !cancelled && setError((e as Error).message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [addressId, shipping, voucherCode]);

  async function place() {
    if (!addressId) return;
    setPlacing(true);
    setError(null);
    try {
      const result = await send<{ paymentId: string }>("/checkout", { body: { addressId, shipping, notes, voucherCode } });
      router.push(`/bayar/${result.paymentId}`);
    } catch (e) {
      setError((e as Error).message);
      setPlacing(false);
    }
  }

  const voucherError = quote.voucher && "error" in quote.voucher ? quote.voucher.error : null;
  const address = quote.address;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="space-y-4">
        <section aria-labelledby="alamat" className="panel">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="alamat" className="flex items-center gap-2 font-bold">
              <PinIcon className="size-5 text-gorga-600" /> Alamat pengiriman
            </h2>
            {addresses.length && !showAddressForm ? (
              <button type="button" className="text-sm font-semibold text-gorga-700 hover:underline" onClick={() => setChangingAddress((v) => !v)}>
                {changingAddress ? "Tutup" : "Ganti"}
              </button>
            ) : null}
          </div>
          {showAddressForm ? (
            <AddressForm
              onSaved={(saved) => {
                setAddresses((list) => [...list, saved]);
                setAddressId(saved.id);
                setShowAddressForm(false);
              }}
              onCancel={addresses.length ? () => setShowAddressForm(false) : undefined}
            />
          ) : changingAddress ? (
            <div className="space-y-2">
              {addresses.map((a) => (
                <label key={a.id} className={`flex cursor-pointer gap-3 rounded-lg border p-3 ${a.id === addressId ? "border-gorga-600 bg-gorga-50" : "border-abu-200"}`}>
                  <input type="radio" name="address" className="mt-1 accent-gorga-600" checked={a.id === addressId} onChange={() => (setAddressId(a.id), setChangingAddress(false))} />
                  <span className="text-sm">
                    <span className="font-semibold">{a.label}</span> · {a.recipient} ({a.phone})
                    <span className="block text-ijuk-soft">{a.street}, {a.district}, {a.city}, {a.province} {a.postalCode}</span>
                  </span>
                </label>
              ))}
              <button type="button" className="btn btn-quiet" onClick={() => setShowAddressForm(true)}>Tambah alamat baru</button>
            </div>
          ) : address ? (
            <p className="text-sm">
              <span className="font-semibold">{address.label}</span> · {address.recipient} ({address.phone})
              <span className="block text-ijuk-soft">{address.street}, {address.district}, {address.city}, {address.province} {address.postalCode}</span>
            </p>
          ) : null}
        </section>

        {quote.groups.map((group) => (
          <section key={group.store.id} aria-label={`Pesanan dari ${group.store.name}`} className="rounded-xl bg-abu-50">
            <header className="flex items-center gap-2 border-b border-abu-100 px-5 py-3">
              <StoreIcon className="size-5 text-ijuk-soft" />
              <span className="font-bold">{group.store.name}</span>
              <span className="text-sm text-ijuk-muted">· dari {group.store.city}</span>
            </header>
            <ul className="divide-y divide-abu-100 px-5">
              {group.items.map((item) => (
                <li key={item.variantId} className="flex gap-3 py-3">
                  <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-abu-100">
                    <ProductImage src={item.image} alt={item.productName} category={item.categorySlug} />
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="line-clamp-1 font-medium">{item.productName}</p>
                    <p className="text-ijuk-muted">{item.variantName}</p>
                    <p className="mt-1">
                      {item.quantity} × <span className="font-semibold">{rupiah(item.price)}</span>
                      {item.flash ? <BoltIcon className="ml-1 inline size-3.5 text-gorga-600" /> : null}
                    </p>
                  </div>
                  <p className="price">{rupiah(item.price * item.quantity)}</p>
                </li>
              ))}
            </ul>
            <div className="grid gap-4 border-t border-abu-100 px-5 py-4 sm:grid-cols-2">
              <fieldset>
                <legend className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                  <TruckIcon className="size-4" /> Pengiriman ({weightLabel(group.weightGrams)})
                </legend>
                {group.shippingOptions.length ? (
                  <div className="space-y-1.5">
                    {group.shippingOptions.map((option) => (
                      <label key={option.code} className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm ${shipping[group.store.id] === option.code ? "border-gorga-600 bg-gorga-50" : "border-abu-200"}`}>
                        <span className="flex items-center gap-2">
                          <input type="radio" name={`ship-${group.store.id}`} className="accent-gorga-600" checked={shipping[group.store.id] === option.code} onChange={() => setShipping((s) => ({ ...s, [group.store.id]: option.code }))} />
                          <span>
                            <span className="font-semibold">{option.label}</span> <span className="text-ijuk-muted">{option.etd}</span>
                          </span>
                        </span>
                        <span className="font-semibold tabular-nums">{rupiah(option.cost)}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-ijuk-muted">Isi alamat untuk melihat ongkir.</p>
                )}
              </fieldset>
              <div>
                <label htmlFor={`note-${group.store.id}`} className="mb-2 block text-sm font-semibold">Catatan untuk penjual</label>
                <textarea
                  id={`note-${group.store.id}`}
                  rows={3}
                  maxLength={300}
                  className="field text-sm"
                  placeholder="mis. warna cadangan, minta dibungkus kado"
                  value={notes[group.store.id] ?? ""}
                  onChange={(e) => setNotes((n) => ({ ...n, [group.store.id]: e.target.value }))}
                />
              </div>
            </div>
          </section>
        ))}
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            setVoucherCode(voucherInput.trim() || undefined);
          }}
        >
          <label htmlFor="voucher" className="mb-2 flex items-center gap-2 font-bold">
            <TicketIcon className="size-5 text-emas-500" /> Voucher
          </label>
          <div className="flex gap-2">
            <input id="voucher" className="field font-semibold uppercase" placeholder="HORAS10" value={voucherInput} onChange={(e) => setVoucherInput(e.target.value.toUpperCase())} />
            <button type="submit" className="btn btn-dark">Pakai</button>
          </div>
          {voucherError ? <p className="mt-2 text-sm text-gorga-700">{voucherError}</p> : null}
          {quote.voucher && !voucherError ? (
            <p className="mt-2 flex items-center justify-between text-sm text-hijau-700">
              {quote.voucher.code}: hemat {rupiah(quote.discount)}
              <button type="button" className="text-ijuk-muted hover:underline" onClick={() => (setVoucherCode(undefined), setVoucherInput(""))}>Hapus</button>
            </p>
          ) : null}
        </form>

        <div className={`panel transition ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
          <h2 className="mb-3 font-bold">Ringkasan</h2>
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between"><dt className="text-ijuk-soft">Subtotal produk</dt><dd>{rupiah(quote.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-ijuk-soft">Ongkos kirim</dt><dd>{rupiah(quote.shippingTotal)}</dd></div>
            {quote.discount ? (
              <div className="flex justify-between text-hijau-700"><dt>Diskon voucher</dt><dd>−{rupiah(quote.discount)}</dd></div>
            ) : null}
            <div className="flex items-baseline justify-between border-t border-abu-100 pt-3">
              <dt className="font-bold">Total bayar</dt>
              <dd className="price text-2xl text-gorga-600">{rupiah(quote.total)}</dd>
            </div>
          </dl>
          {error ? <p role="alert" className="mt-3 rounded-lg bg-gorga-50 px-3 py-2 text-sm text-gorga-700">{error}</p> : null}
          <button type="button" className="btn btn-primary mt-4 w-full py-3" disabled={!addressId || placing || loading || showAddressForm} onClick={() => void place()}>
            {placing ? "Membuat pesanan…" : "Buat pesanan & bayar"}
          </button>
          <p className="mt-3 text-xs text-ijuk-muted">Stok ditahan selama batas waktu pembayaran. <Link href="/keranjang" className="underline">Kembali ke keranjang</Link></p>
        </div>
      </aside>
    </div>
  );
}
