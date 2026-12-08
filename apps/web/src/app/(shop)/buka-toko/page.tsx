import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StoreForm } from "@/components/store-form";
import { requireSession } from "@/lib/api";

export const metadata: Metadata = { title: "Buka toko" };

const POINTS = [
  "Gratis, tanpa biaya bulanan",
  "Varian produk (ukuran, warna) dengan stok masing-masing",
  "Pembayaran QRIS, virtual account, dan e-wallet lewat Midtrans",
  "Dashboard penjualan, stok menipis, dan balasan ulasan",
];

export default async function OpenStorePage() {
  const user = await requireSession("/buka-toko");
  if (user.store) redirect("/penjual");
  return (
    <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1fr_1.2fr]">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Buka toko di Onan</h1>
        <p className="mt-3 text-ijuk-soft">Jual ulos, kopi, makanan khas, atau kerajinanmu ke pembeli di seluruh Indonesia.</p>
        <ul className="mt-6 space-y-3">
          {POINTS.map((point) => (
            <li key={point} className="flex gap-3">
              <span className="mt-1.5 h-2 w-5 shrink-0 rounded-sm bg-gorga-600" aria-hidden="true" />
              {point}
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-2xl bg-abu-50 p-6">
        <StoreForm />
      </div>
    </div>
  );
}
