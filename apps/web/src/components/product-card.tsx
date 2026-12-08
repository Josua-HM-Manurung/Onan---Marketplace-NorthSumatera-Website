import Link from "next/link";
import { discountPercent, rupiah, soldLabel } from "@/lib/format";
import type { ProductCard as Card } from "@/lib/types";
import { StarIcon } from "./icons";
import { ProductImage } from "./product-image";

/** Borderless product tile: the photo carries the card, text sits underneath on the page. */
export function ProductCard({ product }: { product: Card }) {
  const flash = product.flashPrice !== null && product.flashPrice < product.price;
  return (
    <Link href={`/produk/${product.slug}`} className="group flex w-full flex-col">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-abu-100">
        <ProductImage src={product.image} alt={product.name} category={product.categorySlug} className="transition duration-500 group-hover:scale-[1.04]" />
        {flash ? (
          <span className="absolute top-2.5 left-2.5 rounded-full bg-gorga-600 px-2 py-0.5 text-xs font-bold text-white">−{discountPercent(product.price, product.flashPrice!)}%</span>
        ) : null}
        {product.stock === 0 ? <span className="absolute top-2.5 right-2.5 rounded-full bg-ijuk px-2 py-0.5 text-xs font-semibold text-white">Habis</span> : null}
      </div>
      <div className="flex flex-1 flex-col pt-3">
        <p className="text-xs text-ijuk-muted">{product.storeName}</p>
        <p className="mt-0.5 line-clamp-2 text-[15px] leading-snug group-hover:underline group-hover:decoration-1 group-hover:underline-offset-2">{product.name}</p>
        <p className="mt-1.5 flex items-baseline gap-2">
          <span className={`price text-[17px] ${flash ? "text-gorga-600" : ""}`}>{rupiah(flash ? product.flashPrice! : product.price)}</span>
          {flash ? <s className="text-xs text-ijuk-muted">{rupiah(product.price)}</s> : null}
        </p>
        <p className="mt-1 flex items-center gap-2.5 text-xs text-ijuk-soft">
          {product.ratingCount ? (
            <span className="flex items-center gap-0.5">
              <StarIcon className="size-3.5 text-ijuk" />
              <span className="font-semibold text-ijuk">{product.rating.toFixed(1)}</span>
            </span>
          ) : null}
          <span>{soldLabel(product.soldCount)}</span>
          <span className="truncate">{product.storeCity}</span>
        </p>
      </div>
    </Link>
  );
}

export function ProductGrid({ products, columns = 5 }: { products: Card[]; columns?: 4 | 5 }) {
  return (
    <ul className={`grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-5 ${columns === 5 ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
      {products.map((product) => (
        <li key={product.id} className="flex">
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}
