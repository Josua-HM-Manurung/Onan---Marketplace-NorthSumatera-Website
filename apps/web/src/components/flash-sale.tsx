import Link from "next/link";
import { discountPercent, rupiah } from "@/lib/format";
import type { Home } from "@/lib/types";
import { Countdown } from "./countdown";
import { ProductImage } from "./product-image";

export function FlashSale({ sale }: { sale: NonNullable<Home["flashSale"]> }) {
  return (
    <section aria-labelledby="flash">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h2 id="flash" className="text-2xl font-extrabold sm:text-3xl">{sale.name}</h2>
          <p className="mt-1 text-ijuk-soft">Harga khusus dengan kuota terbatas. Begitu kuota habis, harga kembali normal.</p>
        </div>
        <p className="flex items-baseline gap-3 text-sm text-ijuk-soft">
          Berakhir dalam
          <Countdown to={sale.endsAt} className="price text-2xl text-gorga-600" />
        </p>
      </div>
      <ul className="flex snap-x gap-5 overflow-x-auto pb-2 [scrollbar-width:thin]">
        {sale.items.map((item) => {
          const left = item.quota - item.sold;
          const percent = Math.min(100, Math.round((item.sold / item.quota) * 100));
          return (
            <li key={item.flashItemId} className="w-48 shrink-0 snap-start sm:w-52">
              <Link href={`/produk/${item.slug}`} className="group block">
                <div className="relative aspect-square overflow-hidden rounded-xl bg-abu-100">
                  <ProductImage src={item.image} alt={item.name} category={item.categorySlug} className="transition duration-500 group-hover:scale-[1.04]" />
                  <span className="absolute top-2.5 left-2.5 rounded-full bg-gorga-600 px-2 py-0.5 text-xs font-bold text-white">−{discountPercent(item.originalPrice, item.salePrice)}%</span>
                </div>
                <p className="mt-3 line-clamp-1 text-[15px] group-hover:underline group-hover:underline-offset-2">{item.name}</p>
                <p className="mt-1 flex items-baseline gap-2">
                  <span className="price text-[17px] text-gorga-600">{rupiah(item.salePrice)}</span>
                  <s className="text-xs text-ijuk-muted">{rupiah(item.originalPrice)}</s>
                </p>
                <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-abu-100" role="meter" aria-valuemin={0} aria-valuemax={item.quota} aria-valuenow={item.sold} aria-label="Kuota terjual">
                  <div className="h-full rounded-full bg-gorga-600" style={{ width: `${percent}%` }} />
                </div>
                <p className={`mt-1.5 text-xs ${left <= 5 ? "font-semibold text-gorga-700" : "text-ijuk-muted"}`}>{left <= 5 ? `Tinggal ${left} lagi` : `${item.sold} dari ${item.quota} terjual`}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
