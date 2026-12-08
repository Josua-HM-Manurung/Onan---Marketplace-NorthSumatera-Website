"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { send } from "@/lib/client";
import { rupiah } from "@/lib/format";
import type { Category, SellerProductDetail } from "@/lib/types";
import { ImageIcon, PlusIcon, TrashIcon } from "./icons";

type VariantRow = { key: string; id?: string; name: string; sku: string; price: string; stock: string };
const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Aktif", hint: "Tampil dan bisa dibeli" },
  { value: "DRAFT", label: "Draf", hint: "Disimpan, belum tampil" },
  { value: "ARCHIVED", label: "Diarsipkan", hint: "Disembunyikan dari toko" },
] as const;
const MAX_IMAGES = 6;

let counter = 0;
const newRow = (v?: Partial<VariantRow>): VariantRow => ({ key: `v${++counter}`, name: "", sku: "", price: "", stock: "", ...v });

export function ProductEditor({ product, categories }: { product?: SellerProductDetail; categories: Category[] }) {
  const router = useRouter();
  const blocked = product?.status === "BLOCKED";
  const [variants, setVariants] = useState<VariantRow[]>(
    product?.variants.length
      ? product.variants.map((v) => newRow({ id: v.id, name: v.name, sku: v.sku ?? "", price: String(v.price), stock: String(v.stock) }))
      : [newRow({ name: "Standar" })],
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const update = (key: string, patch: Partial<VariantRow>) => setVariants((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <form
        id="produk"
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const body = {
            name: String(f.get("name")).trim(),
            categorySlug: String(f.get("categorySlug")),
            description: String(f.get("description")).trim(),
            weightGrams: Number(f.get("weightGrams")),
            status: String(f.get("status")),
            variants: variants.map((v) => ({ id: v.id, name: v.name.trim(), sku: v.sku.trim() || undefined, price: Number(v.price), stock: Number(v.stock) })),
          };
          setBusy(true);
          setMessage(null);
          try {
            const saved = await send<SellerProductDetail>(product ? `/seller/products/${product.id}` : "/seller/products", { method: product ? "PATCH" : "POST", body });
            if (product) {
              setMessage({ ok: true, text: "Perubahan disimpan" });
              router.refresh();
            } else {
              router.replace(`/penjual/produk/${saved.id}?baru=1`);
            }
          } catch (err) {
            setMessage({ ok: false, text: (err as Error).message });
          } finally {
            setBusy(false);
          }
        }}
      >
        <fieldset disabled={blocked || busy} className="space-y-5">
          <section className="space-y-4 panel">
            <h2 className="font-bold">Informasi produk</h2>
            <div>
              <label className="label" htmlFor="name">Nama produk</label>
              <input id="name" name="name" className="field" required minLength={5} maxLength={140} defaultValue={product?.name} placeholder="Contoh: Ulos Sadum Tarutung motif bunga" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="categorySlug">Kategori</label>
                <select id="categorySlug" name="categorySlug" className="field" defaultValue={product?.categorySlug ?? ""} required>
                  <option value="" disabled>Pilih kategori</option>
                  {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="weightGrams">Berat kirim (gram)</label>
                <input id="weightGrams" name="weightGrams" type="number" inputMode="numeric" min={1} max={50000} className="field" required defaultValue={product?.weightGrams ?? 500} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="description">Deskripsi</label>
              <textarea id="description" name="description" rows={7} maxLength={5000} className="field" defaultValue={product?.description} placeholder="Ceritakan bahan, ukuran, asal pembuatan, dan cara merawatnya." />
            </div>
          </section>

          <section className="panel">
            <h2 className="font-bold">Varian, harga, dan stok</h2>
            <p className="mb-4 text-sm text-ijuk-soft">Isi minimal satu varian. Untuk produk tanpa pilihan, cukup satu varian &ldquo;Standar&rdquo;.</p>
            <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_5rem_2.5rem] gap-2 px-1 pb-1 text-xs font-semibold text-ijuk-muted sm:grid">
              <span>Nama varian</span><span>SKU (opsional)</span><span>Harga (Rp)</span><span>Stok</span><span />
            </div>
            <ul className="space-y-3 sm:space-y-2">
              {variants.map((v, i) => (
                <li key={v.key} className="grid grid-cols-2 gap-2 rounded-lg bg-abu-50 p-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_5rem_2.5rem] sm:bg-transparent sm:p-0">
                  <input aria-label={`Nama varian ${i + 1}`} className="field col-span-2 sm:col-span-1" required maxLength={80} value={v.name} onChange={(e) => update(v.key, { name: e.target.value })} placeholder="Mis. 250 gram" />
                  <input aria-label={`SKU varian ${i + 1}`} className="field col-span-2 sm:col-span-1" maxLength={60} value={v.sku} onChange={(e) => update(v.key, { sku: e.target.value })} placeholder="SKU" />
                  <input aria-label={`Harga varian ${i + 1}`} className="field" type="number" inputMode="numeric" min={100} required value={v.price} onChange={(e) => update(v.key, { price: e.target.value })} placeholder="Harga" />
                  <input aria-label={`Stok varian ${i + 1}`} className="field" type="number" inputMode="numeric" min={0} required value={v.stock} onChange={(e) => update(v.key, { stock: e.target.value })} placeholder="Stok" />
                  <button type="button" className="btn btn-quiet col-span-2 justify-self-end px-2 sm:col-span-1" aria-label={`Hapus varian ${i + 1}`} disabled={variants.length === 1} onClick={() => setVariants((rows) => rows.filter((r) => r.key !== v.key))}>
                    <TrashIcon className="size-4" /><span className="sm:sr-only">Hapus</span>
                  </button>
                </li>
              ))}
            </ul>
            {variants.length < 30 ? (
              <button type="button" className="btn btn-outline mt-3" onClick={() => setVariants((rows) => [...rows, newRow()])}>
                <PlusIcon className="size-4" /> Tambah varian
              </button>
            ) : null}
          </section>
        </fieldset>
      </form>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <section className="panel">
          <h2 className="mb-3 font-bold">Status</h2>
          {blocked ? (
            <p className="rounded-lg bg-gorga-50 p-3 text-sm text-gorga-800">
              Produk diturunkan admin{product?.blockReason ? `: ${product.blockReason}` : ""}. Hubungi admin untuk peninjauan ulang.
            </p>
          ) : (
            <fieldset className="space-y-2" form="produk">
              <legend className="sr-only">Status produk</legend>
              {STATUS_OPTIONS.map((s) => (
                <label key={s.value} className="flex cursor-pointer items-start gap-3 rounded-lg p-2 ring-1 ring-abu-200 has-[:checked]:bg-gorga-50 has-[:checked]:ring-gorga-500">
                  <input type="radio" name="status" value={s.value} form="produk" defaultChecked={(product?.status ?? "ACTIVE") === s.value} className="mt-1 accent-gorga-600" />
                  <span><span className="block text-sm font-semibold">{s.label}</span><span className="text-xs text-ijuk-muted">{s.hint}</span></span>
                </label>
              ))}
            </fieldset>
          )}
          {message ? <p role="status" className={`mt-3 text-sm ${message.ok ? "text-hijau-700" : "text-gorga-700"}`}>{message.text}</p> : null}
          {!blocked ? (
            <button type="submit" form="produk" className="btn btn-primary mt-4 w-full" disabled={busy}>
              {busy ? "Menyimpan…" : product ? "Simpan perubahan" : "Simpan produk"}
            </button>
          ) : null}
          {variants.some((v) => Number(v.price) >= 100) ? (
            <p className="mt-2 text-center text-xs text-ijuk-muted">Harga tampil mulai {rupiah(Math.min(...variants.filter((v) => Number(v.price) >= 100).map((v) => Number(v.price))))}</p>
          ) : null}
        </section>
        {product ? <ImageManager product={product} disabled={blocked} /> : (
          <p className="rounded-xl bg-abu-50 p-5 text-sm text-ijuk-soft">Foto produk bisa ditambahkan setelah produk disimpan.</p>
        )}
      </aside>
    </div>
  );
}

function ImageManager({ product, disabled }: { product: SellerProductDetail; disabled: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const room = MAX_IMAGES - product.images.length;

  return (
    <section className="panel" aria-busy={busy}>
      <h2 className="font-bold">Foto produk</h2>
      <p className="mb-3 text-xs text-ijuk-muted">JPG, PNG, atau WEBP, maks. 3 MB. Foto pertama jadi sampul.</p>
      <ul className="grid grid-cols-3 gap-2">
        {product.images.map((img, i) => (
          <li key={img.id} className="group relative aspect-square overflow-hidden rounded-lg bg-abu-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.url} alt={`Foto ${i + 1}`} className="size-full object-cover" />
            {i === 0 ? <span className="absolute top-1 left-1 rounded bg-ijuk/80 px-1.5 text-[10px] font-semibold text-white">Sampul</span> : null}
            {!disabled ? (
              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-black/70 p-1 opacity-100 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                {i > 0 ? (
                  <button type="button" disabled={busy} className="rounded px-1 text-[11px] font-semibold text-white hover:underline" onClick={() => run(() => send(`/seller/products/${product.id}/images/${img.id}/cover`, { method: "POST" }))}>Sampul</button>
                ) : <span />}
                <button type="button" disabled={busy} aria-label={`Hapus foto ${i + 1}`} className="rounded p-0.5 text-white" onClick={() => run(() => send(`/seller/products/${product.id}/images/${img.id}`, { method: "DELETE" }))}>
                  <TrashIcon className="size-3.5" />
                </button>
              </div>
            ) : null}
          </li>
        ))}
        {room > 0 && !disabled ? (
          <li>
            <button type="button" disabled={busy} onClick={() => input.current?.click()} className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-abu-200 text-xs font-semibold text-ijuk-soft hover:border-gorga-400 hover:text-gorga-700">
              <ImageIcon className="size-5" /> {busy ? "Mengunggah…" : "Tambah"}
            </button>
          </li>
        ) : null}
      </ul>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(e) => {
          const files: File[] = Array.from((e.target as HTMLInputElement).files ?? []).slice(0, room);
          e.target.value = "";
          if (!files.length) return;
          if (files.some((f) => f.size > 3 * 1024 * 1024)) return setError("Ukuran tiap foto maksimal 3 MB");
          const form = new FormData();
          files.forEach((f) => form.append("images", f));
          void run(() => send(`/seller/products/${product.id}/images`, { form }));
        }}
      />
      {error ? <p role="alert" className="mt-2 text-sm text-gorga-700">{error}</p> : null}
    </section>
  );
}
