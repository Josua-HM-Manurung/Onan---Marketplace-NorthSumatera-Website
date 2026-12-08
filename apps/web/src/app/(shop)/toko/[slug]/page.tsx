import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PinIcon, StarIcon } from "@/components/icons";
import { ProductGrid } from "@/components/product-card";
import { api, apiOrNull } from "@/lib/api";
import { formatDate, soldLabel } from "@/lib/format";
import type { SearchResult, StoreInfo } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const store = await apiOrNull<StoreInfo>(`/catalog/stores/${encodeURIComponent((await params).slug)}`);
  return { title: store?.name ?? "Toko tidak ditemukan", description: store?.tagline ?? undefined };
}

const SORTS = [
  { value: "terlaris", label: "Terlaris" },
  { value: "terbaru", label: "Terbaru" },
  { value: "termurah", label: "Termurah" },
];

export default async function StorePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ urut?: string }> }) {
  const { slug } = await params;
  const { urut } = await searchParams;
  const sort = SORTS.some((s) => s.value === urut) ? urut! : "terlaris";
  const store = await apiOrNull<StoreInfo>(`/catalog/stores/${encodeURIComponent(slug)}`);
  if (!store) notFound();
  const products = await api<SearchResult>(`/catalog/products?store=${encodeURIComponent(slug)}&sort=${sort}&pageSize=60`);

  return (
    <div className="space-y-14">
      <section className="-mt-8 ml-[calc(50%-50vw)] w-screen bg-ijuk text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-end">
          <div>
            <p className="flex items-center gap-2 text-sm text-white/60"><PinIcon className="size-4" /> {store.city}, {store.province}</p>
            <h1 className="font-wide mt-3 text-4xl leading-[1.02] font-extrabold sm:text-5xl">{store.name}</h1>
            {store.tagline ? <p className="mt-4 max-w-xl text-lg text-white/75">{store.tagline}</p> : null}
            {store.description ? <p className="mt-4 max-w-2xl leading-relaxed text-white/60">{store.description}</p> : null}
          </div>
          <dl className="grid grid-cols-3 gap-6 border-t border-white/15 pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
            <div>
              <dt className="text-sm text-white/55">Rating</dt>
              <dd className="price mt-1 flex items-center gap-1.5 text-3xl"><StarIcon className="size-5 text-gorga-400" />{store.rating || "–"}</dd>
            </div>
            <div>
              <dt className="text-sm text-white/55">Produk</dt>
              <dd className="price mt-1 text-3xl">{store.productCount}</dd>
            </div>
            <div>
              <dt className="text-sm text-white/55">Terjual</dt>
              <dd className="price mt-1 text-3xl">{soldLabel(store.soldCount).replace(" terjual", "")}</dd>
            </div>
          </dl>
        </div>
        <p className="mx-auto max-w-7xl px-4 pb-8 text-xs text-white/40">Bergabung di Onan sejak {formatDate(store.createdAt)}</p>
        <div className="ulos-stripes h-1.5" aria-hidden="true" />
      </section>

      <section aria-labelledby="produk-toko">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <h2 id="produk-toko" className="text-2xl font-extrabold">Semua produk ({products.total})</h2>
          <nav aria-label="Urutkan" className="flex gap-1.5">
            {SORTS.map((s) => (
              <Link key={s.value} href={`/toko/${slug}?urut=${s.value}`} aria-current={sort === s.value ? "true" : undefined} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${sort === s.value ? "bg-ijuk text-white" : "hover:bg-abu-50"}`}>
                {s.label}
              </Link>
            ))}
          </nav>
        </div>
        <ProductGrid products={products.items} />
      </section>
    </div>
  );
}
