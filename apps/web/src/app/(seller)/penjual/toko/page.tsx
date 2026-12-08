import type { Metadata } from "next";
import { StoreForm } from "@/components/store-form";
import { api } from "@/lib/api";
import type { SellerStore } from "@/lib/types";

export const metadata: Metadata = { title: "Profil toko" };

export default async function StoreSettings() {
  const store = await api<SellerStore>("/seller/store", { next: "/penjual/toko" });
  return (
    <div className="max-w-2xl">
      <h1 className="mb-1 text-2xl font-extrabold">Profil toko</h1>
      <p className="mb-5 text-sm text-ijuk-soft">Lokasi toko dipakai untuk menghitung ongkos kirim ke pembeli.</p>
      <div className="panel"><StoreForm store={store} /></div>
    </div>
  );
}
