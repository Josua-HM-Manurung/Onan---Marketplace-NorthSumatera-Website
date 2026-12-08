import type { Metadata } from "next";
import Link from "next/link";
import { PlusIcon } from "@/components/icons";
import { ProductImage } from "@/components/product-image";
import { api } from "@/lib/api";
import { rupiah } from "@/lib/format";
import type { SellerProduct } from "@/lib/types";

export const metadata: Metadata = { title: "Produk saya" };

const TABS = [
  { value: "", label: "Semua" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "DRAFT", label: "Draf" },
  { value: "ARCHIVED", label: "Diarsipkan" },
  { value: "BLOCKED", label: "Diturunkan" },
];
const STATUS_STYLE: Record<string, { label: string; cls: string }> = {
  ACTIVE: { label: "Aktif", cls: "bg-hijau-50 text-hijau-700" },
  DRAFT: { label: "Draf", cls: "bg-abu-100 text-ijuk-soft" },
  ARCHIVED: { label: "Diarsipkan", cls: "bg-abu-100 text-ijuk-muted" },
  BLOCKED: { label: "Diturunkan admin", cls: "bg-gorga-50 text-gorga-700" },
};

export default async function SellerProducts({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const active = TABS.some((t) => t.value === status) ? (status ?? "") : "";
  const products = await api<SellerProduct[]>(`/seller/products${active ? `?status=${active}` : ""}`, { next: "/penjual/produk" });

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Produk</h1>
        <Link href="/penjual/produk/baru" className="btn btn-primary"><PlusIcon className="size-4" /> Tambah produk</Link>
      </div>
      <nav aria-label="Filter status produk" className="-mx-4 mb-4 overflow-x-auto px-4">
        <ul className="flex gap-1.5">
          {TABS.map((t) => (
            <li key={t.value}>
              <Link href={t.value ? `/penjual/produk?status=${t.value}` : "/penjual/produk"} aria-current={active === t.value ? "page" : undefined} className={`block rounded-full px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap ${active === t.value ? "bg-ijuk text-white" : "bg-abu-50"}`}>
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {products.length ? (
        <ul className="divide-y divide-abu-100 overflow-hidden rounded-xl bg-abu-50">
          {products.map((p) => {
            const s = STATUS_STYLE[p.status];
            return (
              <li key={p.id}>
                <Link href={`/penjual/produk/${p.id}`} className="flex items-center gap-4 p-4 hover:bg-abu-50">
                  <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-abu-100">
                    <ProductImage src={p.image} category={p.categorySlug} alt={p.name} className="size-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{p.name}</p>
                    <p className="text-sm text-ijuk-muted">{p.categoryName} · {p.variantCount} varian</p>
                    <span className={`mt-1 inline-block rounded px-1.5 py-0.5 text-xs font-semibold ${s.cls}`}>{s.label}</span>
                  </div>
                  <dl className="hidden grid-cols-3 gap-6 text-right text-sm sm:grid">
                    <div><dt className="text-xs text-ijuk-muted">Harga</dt><dd className="price">{rupiah(p.price)}</dd></div>
                    <div><dt className="text-xs text-ijuk-muted">Stok</dt><dd className={`font-semibold ${p.stock === 0 ? "text-gorga-700" : ""}`}>{p.stock}</dd></div>
                    <div><dt className="text-xs text-ijuk-muted">Terjual</dt><dd className="font-semibold">{p.soldCount}</dd></div>
                  </dl>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-2xl bg-abu-50 p-10 text-center">
          <p className="text-lg font-bold">Belum ada produk di sini</p>
          <Link href="/penjual/produk/baru" className="btn btn-primary mt-5">Tambah produk</Link>
        </div>
      )}
    </div>
  );
}
