import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "@/components/icons";
import { ProductEditor } from "@/components/product-editor";
import { api, apiOrNull } from "@/lib/api";
import type { Category, SellerProductDetail } from "@/lib/types";

export const metadata: Metadata = { title: "Ubah produk" };

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ baru?: string }> }) {
  const { id } = await params;
  const { baru } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [product, categories] = await Promise.all([
    apiOrNull<SellerProductDetail>(`/seller/products/${id}`, { next: `/penjual/produk/${id}` }),
    api<Category[]>("/catalog/categories"),
  ]);
  if (!product) notFound();

  return (
    <div>
      <Link href="/penjual/produk" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ijuk-soft hover:text-ijuk"><ChevronLeft className="size-4" /> Produk</Link>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Ubah produk</h1>
        {product.status === "ACTIVE" ? <Link href={`/produk/${product.slug}`} className="btn btn-outline">Lihat di toko</Link> : null}
      </div>
      {baru ? <p className="mb-4 rounded-xl bg-hijau-50 p-4 text-sm text-hijau-700">Produk tersimpan. Tambahkan foto agar pembeli lebih yakin.</p> : null}
      <ProductEditor key={product.id} product={product} categories={categories} />
    </div>
  );
}
