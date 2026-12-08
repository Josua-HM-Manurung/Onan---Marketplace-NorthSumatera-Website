import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "@/components/icons";
import { ProductEditor } from "@/components/product-editor";
import { api } from "@/lib/api";
import type { Category } from "@/lib/types";

export const metadata: Metadata = { title: "Tambah produk" };

export default async function NewProduct() {
  const categories = await api<Category[]>("/catalog/categories");
  return (
    <div>
      <Link href="/penjual/produk" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ijuk-soft hover:text-ijuk"><ChevronLeft className="size-4" /> Produk</Link>
      <h1 className="mb-5 text-2xl font-extrabold">Tambah produk</h1>
      <ProductEditor categories={categories} />
    </div>
  );
}
