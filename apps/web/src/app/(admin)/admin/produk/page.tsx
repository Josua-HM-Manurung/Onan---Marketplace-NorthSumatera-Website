import type { Metadata } from "next";
import Link from "next/link";
import { BlockProduct } from "@/components/admin-actions";
import { SearchIcon } from "@/components/icons";
import { ProductImage } from "@/components/product-image";
import { api } from "@/lib/api";
import { rupiah } from "@/lib/format";
import type { AdminProduct } from "@/lib/types";

export const metadata: Metadata = { title: "Moderasi produk" };

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const query = q.trim().slice(0, 80);
  const products = await api<AdminProduct[]>(`/admin/products${query ? `?q=${encodeURIComponent(query)}` : ""}`, { next: "/admin/produk" });
  return (
    <div>
      <h1 className="mb-1 text-2xl font-extrabold">Moderasi produk</h1>
      <p className="mb-4 text-sm text-ijuk-soft">Produk yang diturunkan tidak tampil dan tidak bisa diubah penjual sampai dipulihkan.</p>
      <form role="search" className="mb-4 flex gap-2">
        <label htmlFor="q" className="sr-only">Cari produk atau toko</label>
        <input id="q" name="q" type="search" defaultValue={query} className="field" placeholder="Cari produk atau toko" />
        <button type="submit" className="btn btn-dark" aria-label="Cari"><SearchIcon className="size-4" /></button>
      </form>
      {products.length ? (
        <ul className="divide-y divide-abu-100 overflow-hidden rounded-xl bg-abu-50">
          {products.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="size-14 shrink-0 overflow-hidden rounded-lg bg-abu-100">
                <ProductImage src={p.image} category={p.categorySlug} alt={p.name} className="size-full object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <Link href={`/produk/${p.slug}`} className="block truncate font-semibold hover:underline">{p.name}</Link>
                <p className="text-sm text-ijuk-soft">{p.storeName} · {rupiah(p.price)}{p.status === "DRAFT" ? " · draf" : ""}</p>
                {p.status === "BLOCKED" ? <p className="mt-0.5 text-xs font-semibold text-gorga-700">Diturunkan: {p.blockReason}</p> : null}
              </div>
              <div className="flex w-full justify-end sm:w-auto sm:max-w-sm"><BlockProduct id={p.id} blocked={p.status === "BLOCKED"} /></div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl bg-abu-50 p-10 text-center text-ijuk-soft">Tidak ada produk yang cocok.</p>
      )}
    </div>
  );
}
