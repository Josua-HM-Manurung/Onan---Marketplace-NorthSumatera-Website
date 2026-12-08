import Link from "next/link";
import { CategoryArt } from "@/components/category-art";
import { FlashSale } from "@/components/flash-sale";
import { StarIcon } from "@/components/icons";
import { ProductGrid } from "@/components/product-card";
import { ProductImage } from "@/components/product-image";
import { api } from "@/lib/api";
import { rupiah } from "@/lib/format";
import type { Home } from "@/lib/types";

const ORIGINS = [
  {
    title: "Ulos dari tepi Toba",
    body: "Ditenun dengan alat gedogan oleh penenun di Toba dan Tarutung. Satu helai bisa memakan waktu dua minggu.",
    href: "/cari?kategori=ulos-tenun",
    cta: "Lihat ulos & tenun",
  },
  {
    title: "Kopi dataran tinggi",
    body: "Arabika Lintong dan robusta Sidikalang dari kebun petani, disangrai dalam jumlah kecil supaya tetap segar.",
    href: "/cari?kategori=kopi",
    cta: "Lihat kopi",
  },
  {
    title: "Rasa dapur Batak",
    body: "Andaliman, sambal tuktuk, bika ambon, dan kacang sihobuk. Dibuat setiap hari di Medan dan sekitarnya.",
    href: "/cari?kategori=bumbu-rempah",
    cta: "Lihat bumbu & makanan",
  },
];

export default async function HomePage() {
  const home = await api<Home>("/catalog/home");
  const [lead, second, third] = home.popular;
  const productTotal = home.categories.reduce((sum, c) => sum + c.productCount, 0);

  return (
    <div className="space-y-24">
      {/* Hero: full-bleed black field, wide headline, three photos from the best sellers. */}
      <section className="-mt-8 ml-[calc(50%-50vw)] w-screen bg-ijuk text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:py-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:py-24">
          <div>
            <h1 className="font-wide text-[2.6rem] leading-[0.98] font-extrabold sm:text-6xl lg:text-[4.4rem]">Dari tepi Toba, langsung ke rumahmu.</h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-white/70">
              Ulos tenun tangan, kopi Lintong, andaliman, dan ukiran Samosir. Dibeli langsung dari penenun, petani, dan pengrajin di Sumatera Utara.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Link href="/cari" className="btn btn-primary px-6 py-3.5 text-base">Mulai belanja</Link>
              <Link href="/cari?kategori=ulos-tenun" className="link text-white hover:text-white/80">Jelajahi ulos</Link>
            </div>
            <dl className="mt-14 flex flex-wrap gap-x-10 gap-y-4 border-t border-white/15 pt-6 text-sm">
              <div><dt className="text-white/50">Penjual lokal</dt><dd className="mt-0.5 font-semibold">{home.stores.length} toko di Sumut</dd></div>
              <div><dt className="text-white/50">Produk asli</dt><dd className="mt-0.5 font-semibold">{productTotal} produk</dd></div>
              <div><dt className="text-white/50">Pembayaran</dt><dd className="mt-0.5 font-semibold">Aman lewat Midtrans</dd></div>
            </dl>
          </div>
          {lead ? (
            <div className="grid h-[26rem] grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] grid-rows-2 gap-4 sm:h-[32rem]">
              <Link href={`/produk/${lead.slug}`} className="group relative row-span-2 overflow-hidden rounded-2xl bg-white/5">
                <div className="absolute inset-0">
                  <ProductImage src={lead.image} alt={lead.name} category={lead.categorySlug} className="transition duration-700 group-hover:scale-[1.03]" />
                </div>
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-5 pt-20">
                  <p className="text-sm text-white/70">Paling laris</p>
                  <p className="font-semibold">{lead.name}</p>
                  <p className="price mt-0.5">{rupiah(lead.flashPrice ?? lead.price)}</p>
                </div>
              </Link>
              {[second, third].filter(Boolean).map((p) => (
                <Link key={p.id} href={`/produk/${p.slug}`} className="group relative overflow-hidden rounded-2xl bg-white/5" aria-label={p.name}>
                  <div className="absolute inset-0">
                    <ProductImage src={p.image} alt={p.name} category={p.categorySlug} className="transition duration-700 group-hover:scale-[1.04]" />
                  </div>
                </Link>
              ))}
            </div>
          ) : null}
        </div>
        <div className="gorga-band h-5" aria-hidden="true" />
      </section>

      <section aria-labelledby="kategori">
        <h2 id="kategori" className="mb-8 text-2xl font-extrabold sm:text-3xl">Belanja menurut kategori</h2>
        <ul className="grid grid-cols-3 gap-x-4 gap-y-8 sm:grid-cols-6">
          {home.categories.map((category) => (
            <li key={category.slug}>
              <Link href={`/cari?kategori=${category.slug}`} className="group block">
                <div className="aspect-square overflow-hidden rounded-full">
                  <CategoryArt category={category.slug} seed={category.name} className="size-full transition duration-500 group-hover:scale-105" />
                </div>
                <p className="mt-3 text-center font-semibold group-hover:text-gorga-700">{category.name}</p>
                <p className="text-center text-sm text-ijuk-muted">{category.productCount} produk</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {home.flashSale?.items.length ? <FlashSale sale={home.flashSale} /> : null}

      <section aria-labelledby="terlaris">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 id="terlaris" className="text-2xl font-extrabold sm:text-3xl">Paling laris bulan ini</h2>
          <Link href="/cari?urut=terlaris" className="link shrink-0 text-sm">Lihat semua</Link>
        </div>
        <ProductGrid products={home.popular} />
      </section>

      <section aria-labelledby="asal" className="border-t border-ijuk pt-10">
        <h2 id="asal" className="max-w-2xl text-2xl font-extrabold sm:text-3xl">Setiap barang punya kampung halaman.</h2>
        <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-abu-200">
          {ORIGINS.map((o, i) => (
            <div key={o.title} className={i ? "md:pl-8" : "md:pr-8"}>
              <h3 className="text-lg font-bold">{o.title}</h3>
              <p className="mt-2 leading-relaxed text-ijuk-soft">{o.body}</p>
              <Link href={o.href} className="link mt-4 inline-block text-sm">{o.cta}</Link>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="toko">
        <h2 id="toko" className="mb-2 text-2xl font-extrabold sm:text-3xl">Kenali penjualnya</h2>
        <p className="mb-8 text-ijuk-soft">Toko-toko kecil dari Toba, Siantar, Medan, dan Samosir.</p>
        <ul className="grid gap-x-12 sm:grid-cols-2">
          {home.stores.map((store) => (
            <li key={store.slug} className="border-t border-abu-200">
              <Link href={`/toko/${store.slug}`} className="group flex gap-5 py-6">
                <div className="size-20 shrink-0 overflow-hidden rounded-full bg-abu-100">
                  <ProductImage src={store.image} alt={store.name} category="kerajinan" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-xl font-bold group-hover:text-gorga-700">{store.name}</p>
                  {store.tagline ? <p className="mt-1 text-ijuk-soft">{store.tagline}</p> : null}
                  <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ijuk-muted">
                    <span>{store.city}</span>
                    {store.rating ? <span className="flex items-center gap-1"><StarIcon className="size-3.5 text-ijuk" /> {store.rating}</span> : null}
                    <span>{store.productCount} produk</span>
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="terbaru">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 id="terbaru" className="text-2xl font-extrabold sm:text-3xl">Baru di Onan</h2>
          <Link href="/cari?urut=terbaru" className="link shrink-0 text-sm">Lihat semua</Link>
        </div>
        <ProductGrid products={home.newest} />
      </section>

      <section className="grid items-end gap-8 border-t border-ijuk pt-10 md:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <h2 className="font-wide max-w-2xl text-3xl leading-[1.05] font-extrabold sm:text-[2.6rem]">Punya usaha di Sumatera Utara? Buka lapakmu di Onan.</h2>
          <p className="mt-4 max-w-xl text-ijuk-soft">Gratis. Atur varian dan stok, terima pembayaran lewat Midtrans, dan pantau penjualan dari satu dashboard.</p>
        </div>
        <Link href="/buka-toko" className="btn btn-dark px-6 py-3.5 text-base">Buka toko gratis</Link>
      </section>
    </div>
  );
}
