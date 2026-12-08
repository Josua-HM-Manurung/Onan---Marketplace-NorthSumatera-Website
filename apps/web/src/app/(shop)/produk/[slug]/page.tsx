import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BuyBox } from "@/components/buy-box";
import { Gallery } from "@/components/gallery";
import { ChevronRight, StarIcon, StoreIcon, TruckIcon } from "@/components/icons";
import { ProductGrid } from "@/components/product-card";
import { Stars } from "@/components/stars";
import { apiOrNull, getSession } from "@/lib/api";
import { formatDate, soldLabel, weightLabel } from "@/lib/format";
import type { ProductDetail, Review } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const product = await apiOrNull<ProductDetail>(`/catalog/products/${encodeURIComponent((await params).slug)}`);
  return product ? { title: product.name, description: product.description.slice(0, 160) } : { title: "Produk tidak ditemukan" };
}

export default async function ProductPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ bintang?: string }> }) {
  const { slug } = await params;
  const { bintang } = await searchParams;
  const [product, user] = await Promise.all([apiOrNull<ProductDetail>(`/catalog/products/${encodeURIComponent(slug)}`), getSession()]);
  if (!product) notFound();
  const filter = bintang && /^[1-5]$/.test(bintang) ? Number(bintang) : null;
  const reviews = filter ? ((await apiOrNull<Review[]>(`/catalog/products/${encodeURIComponent(slug)}/reviews?rating=${filter}`)) ?? []) : product.reviews;
  const maxCount = Math.max(1, ...product.ratingBreakdown.map((r) => r.count));

  return (
    <div className="space-y-16">
      <nav aria-label="Lokasi halaman" className="flex items-center gap-1 text-sm text-ijuk-soft">
        <Link href="/" className="hover:text-ijuk">Beranda</Link>
        <ChevronRight className="size-4" />
        <Link href={`/cari?kategori=${product.categorySlug}`} className="hover:text-ijuk">{product.categoryName}</Link>
        <ChevronRight className="size-4" />
        <span className="truncate text-ijuk">{product.name}</span>
      </nav>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] xl:gap-14">
        <Gallery images={product.images} name={product.name} category={product.categorySlug} />
        <div className="lg:pt-2">
          <Link href={`/toko/${product.store.slug}`} className="text-sm font-semibold text-ijuk-soft hover:text-gorga-700">{product.store.name}</Link>
          <h1 className="mt-1 text-3xl leading-[1.1] font-extrabold sm:text-4xl">{product.name}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ijuk-soft">
            {product.ratingCount ? (
              <a href="#ulasan" className="flex items-center gap-1.5 hover:text-ijuk">
                <Stars value={product.rating} className="size-4" />
                <span className="font-semibold text-ijuk">{product.rating.toFixed(1)}</span>
                <span className="underline underline-offset-2">{product.ratingCount} ulasan</span>
              </a>
            ) : (
              <span>Belum ada ulasan</span>
            )}
            <span>{soldLabel(product.soldCount)}</span>
          </p>
          <div className="mt-8">
            <BuyBox slug={product.slug} variants={product.variants} loggedIn={Boolean(user)} ownStore={user?.store?.slug === product.store.slug} />
          </div>
          <dl className="mt-8 divide-y divide-abu-200 border-y border-abu-200 text-sm">
            <div className="flex gap-4 py-4">
              <dt className="flex w-28 shrink-0 items-center gap-2 text-ijuk-soft"><TruckIcon className="size-4" /> Pengiriman</dt>
              <dd>Dari {product.store.city}, {product.store.province}. Berat {weightLabel(product.weightGrams)}, ongkir dihitung saat checkout.</dd>
            </div>
            <div className="flex items-center gap-4 py-4">
              <dt className="flex w-28 shrink-0 items-center gap-2 text-ijuk-soft"><StoreIcon className="size-4" /> Penjual</dt>
              <dd className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2">
                <span>
                  <span className="font-semibold">{product.store.name}</span>
                  <span className="ml-2 text-ijuk-muted">{product.store.city}, {product.store.productCount} produk</span>
                </span>
                <Link href={`/toko/${product.store.slug}`} className="link">Kunjungi toko</Link>
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <section aria-labelledby="deskripsi" className="grid gap-4 border-t border-ijuk pt-8 lg:grid-cols-[16rem_minmax(0,46rem)]">
        <h2 id="deskripsi" className="text-xl font-extrabold">Tentang produk ini</h2>
        <div className="space-y-4 text-[17px] leading-relaxed text-ijuk-soft">
          {product.description.split(/\n{2,}/).map((paragraph, i) => (
            <p key={i} className="whitespace-pre-line">{paragraph}</p>
          ))}
        </div>
      </section>

      <section id="ulasan" aria-labelledby="ulasan-judul" className="scroll-mt-32 border-t border-ijuk pt-8">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[16rem_minmax(0,46rem)]">
          <div>
            <h2 id="ulasan-judul" className="mb-4 text-xl font-extrabold">Ulasan pembeli</h2>
            <p className="flex items-baseline gap-2">
              <span className="price text-6xl">{product.rating ? product.rating.toFixed(1) : "–"}</span>
              <span className="text-ijuk-soft">/ 5</span>
            </p>
            <Stars value={product.rating} className="size-5" />
            <p className="mt-1 text-sm text-ijuk-soft">{product.ratingCount} ulasan</p>
            <ul className="mt-4 space-y-1.5">
              {product.ratingBreakdown.map((row) => (
                <li key={row.rating}>
                  <Link href={filter === row.rating ? `/produk/${slug}#ulasan` : `/produk/${slug}?bintang=${row.rating}#ulasan`} className={`grid grid-cols-[2rem_1fr_2rem] items-center gap-2 rounded px-1 text-sm ${filter === row.rating ? "bg-abu-100 font-semibold" : "hover:bg-abu-50"}`}>
                    <span className="flex items-center gap-0.5">{row.rating}<StarIcon className="size-3.5 text-ijuk" /></span>
                    <span className="h-1.5 rounded-full bg-abu-100">
                      <span className="block h-1.5 rounded-full bg-ijuk" style={{ width: `${(row.count / maxCount) * 100}%` }} />
                    </span>
                    <span className="text-right text-ijuk-soft tabular-nums">{row.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            {filter ? (
              <p className="mb-3 text-sm">
                Menampilkan ulasan bintang {filter}. <Link href={`/produk/${slug}#ulasan`} className="font-semibold text-gorga-700 hover:underline">Tampilkan semua</Link>
              </p>
            ) : null}
            {reviews.length ? (
              <ul className="divide-y divide-abu-200">
                {reviews.map((review) => (
                  <li key={review.id} className="py-6 first:pt-0">
                    <div className="flex items-center gap-3">
                      <Stars value={review.rating} />
                      <span className="text-sm font-semibold">{review.buyerName}</span>
                      <span className="text-xs text-ijuk-muted">{formatDate(review.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-xs text-ijuk-muted">Varian: {review.variantName}</p>
                    {review.body ? <p className="mt-2 leading-relaxed">{review.body}</p> : null}
                    {review.sellerReply ? (
                      <div className="mt-4 border-l-2 border-gorga-600 pl-4 text-sm">
                        <p className="font-semibold">Balasan penjual</p>
                        <p className="text-ijuk-soft">{review.sellerReply}</p>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-ijuk-soft">Belum ada ulasan{filter ? ` dengan bintang ${filter}` : ""}.</p>
            )}
          </div>
        </div>
      </section>

      {product.related.length ? (
        <section aria-labelledby="serupa">
          <h2 id="serupa" className="mb-8 text-2xl font-extrabold">Mungkin kamu juga suka</h2>
          <ProductGrid products={product.related} />
        </section>
      ) : null}
    </div>
  );
}
