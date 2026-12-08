import type { Metadata } from "next";
import Link from "next/link";
import { ProductGrid } from "@/components/product-card";
import { StarIcon } from "@/components/icons";
import { api } from "@/lib/api";
import type { Category, SearchResult } from "@/lib/types";

type Params = { q?: string; kategori?: string; kota?: string; min?: string; max?: string; rating?: string; urut?: string; hal?: string };

export async function generateMetadata({ searchParams }: { searchParams: Promise<Params> }): Promise<Metadata> {
  const { q } = await searchParams;
  return { title: q ? `Hasil pencarian "${q}"` : "Semua produk" };
}

const SORTS = [
  { value: "relevan", label: "Paling sesuai" },
  { value: "terlaris", label: "Terlaris" },
  { value: "terbaru", label: "Terbaru" },
  { value: "termurah", label: "Harga terendah" },
  { value: "termahal", label: "Harga tertinggi" },
  { value: "rating", label: "Rating tertinggi" },
];

const toInt = (value?: string) => (value && /^\d+$/.test(value) ? value : undefined);

export default async function SearchPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const sort = SORTS.some((s) => s.value === params.urut) ? params.urut! : "relevan";
  const page = Number(toInt(params.hal) ?? 1);
  const query = new URLSearchParams();
  if (params.q) query.set("q", params.q.slice(0, 100));
  if (params.kategori) query.set("category", params.kategori);
  if (params.kota) query.set("city", params.kota);
  if (toInt(params.min)) query.set("minPrice", params.min!);
  if (toInt(params.max)) query.set("maxPrice", params.max!);
  if (toInt(params.rating)) query.set("rating", params.rating!);
  query.set("sort", sort);
  query.set("page", String(page));
  query.set("pageSize", "20");

  const [result, categories] = await Promise.all([api<SearchResult>(`/catalog/products?${query}`), api<Category[]>("/catalog/categories")]);
  const category = categories.find((c) => c.slug === params.kategori);
  const pages = Math.max(1, Math.ceil(result.total / result.pageSize));

  /** Link to this page with some parameters changed (null removes one). */
  const href = (changes: Partial<Record<keyof Params, string | null>>) => {
    const next = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
    next.delete("hal");
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === undefined) next.delete(key);
      else next.set(key, value);
    }
    const qs = next.toString();
    return `/cari${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12">
      <aside aria-label="Filter" className="space-y-8 lg:sticky lg:top-40 lg:self-start">
        <div>
          <h2 className="mb-3 text-sm font-bold">Kategori</h2>
          <ul className="space-y-0.5 text-sm">
            <li>
              <Link href={href({ kategori: null })} className={`block border-l-2 py-1.5 pl-3 ${!params.kategori ? "border-gorga-600 font-semibold text-ijuk" : "border-transparent text-ijuk-soft hover:text-ijuk"}`}>
                Semua kategori
              </Link>
            </li>
            {categories.map((c) => (
              <li key={c.slug}>
                <Link
                  href={href({ kategori: c.slug })}
                  className={`flex justify-between border-l-2 py-1.5 pl-3 ${params.kategori === c.slug ? "border-gorga-600 font-semibold text-ijuk" : "border-transparent text-ijuk-soft hover:text-ijuk"}`}
                >
                  {c.name} <span className="text-ijuk-muted">{c.productCount}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <form action="/cari" className="space-y-5 border-t border-abu-200 pt-6">
          {params.q ? <input type="hidden" name="q" value={params.q} /> : null}
          {params.kategori ? <input type="hidden" name="kategori" value={params.kategori} /> : null}
          <input type="hidden" name="urut" value={sort} />
          <fieldset>
            <legend className="mb-2 text-sm font-bold">Harga</legend>
            <div className="flex items-center gap-2">
              <label className="sr-only" htmlFor="min">Harga minimum</label>
              <input id="min" name="min" inputMode="numeric" placeholder="Min" defaultValue={params.min} className="field py-2 text-sm" />
              <span aria-hidden="true">–</span>
              <label className="sr-only" htmlFor="max">Harga maksimum</label>
              <input id="max" name="max" inputMode="numeric" placeholder="Maks" defaultValue={params.max} className="field py-2 text-sm" />
            </div>
          </fieldset>
          <div>
            <label htmlFor="kota" className="mb-2 block text-sm font-bold">Lokasi toko</label>
            <select id="kota" name="kota" defaultValue={params.kota ?? ""} className="field py-2 text-sm">
              <option value="">Semua lokasi</option>
              {(result.cities ?? []).map((city) => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-bold">Rating</legend>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="rating" value="4" defaultChecked={params.rating === "4"} className="size-4 accent-gorga-600" />
              <StarIcon className="size-4 text-ijuk" /> 4 ke atas
            </label>
          </fieldset>
          <button type="submit" className="btn btn-dark w-full">Terapkan filter</button>
        </form>
      </aside>

      <section aria-labelledby="hasil" className="min-w-0">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-abu-200 pb-5">
          <div>
            <h1 id="hasil" className="text-3xl font-extrabold">{params.q ? `"${params.q}"` : (category?.name ?? "Semua produk")}</h1>
            <p className="mt-1 text-sm text-ijuk-soft">{result.total} produk ditemukan</p>
          </div>
          <nav aria-label="Urutkan" className="flex flex-wrap gap-1.5">
            {SORTS.filter((s) => s.value !== "relevan" || params.q).map((s) => (
              <Link
                key={s.value}
                href={href({ urut: s.value })}
                aria-current={sort === s.value ? "true" : undefined}
                className={`rounded-full px-3 py-1.5 text-sm font-semibold ${sort === s.value ? "bg-ijuk text-white" : "bg-abu-50 hover:bg-abu-100"}`}
              >
                {s.label}
              </Link>
            ))}
          </nav>
        </div>

        {result.items.length ? (
          <ProductGrid products={result.items} columns={4} />
        ) : (
          <div className="rounded-2xl bg-abu-50 p-10 text-center">
            <p className="text-lg font-bold">Produk tidak ditemukan</p>
            <p className="mt-1 text-ijuk-soft">Coba kata kunci lain, atau hapus beberapa filter.</p>
            <Link href="/cari" className="btn btn-outline mt-5">Lihat semua produk</Link>
          </div>
        )}

        {pages > 1 ? (
          <nav aria-label="Halaman" className="mt-12 flex justify-center gap-1.5">
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <Link
                key={n}
                href={`${href({})}${href({}).includes("?") ? "&" : "?"}hal=${n}`}
                aria-current={n === page ? "page" : undefined}
                className={`flex size-10 items-center justify-center rounded-full text-sm font-semibold ${n === page ? "bg-ijuk text-white" : "hover:bg-abu-50"}`}
              >
                {n}
              </Link>
            ))}
          </nav>
        ) : null}
      </section>
    </div>
  );
}
