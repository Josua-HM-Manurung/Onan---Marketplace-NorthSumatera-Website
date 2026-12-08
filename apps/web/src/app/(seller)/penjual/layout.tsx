import Link from "next/link";
import { redirect } from "next/navigation";
import { StoreIcon } from "@/components/icons";
import { SideNav } from "@/components/side-nav";
import { SiteHeader } from "@/components/site-header";
import { api, requireSession } from "@/lib/api";
import type { OrderList } from "@/lib/types";

export default async function SellerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireSession("/penjual");
  if (!user.store) redirect("/buka-toko");
  const orders = await api<OrderList>("/seller/orders?status=diproses", { next: "/penjual" });
  const toHandle = (orders.counts.PAID ?? 0) + (orders.counts.PROCESSING ?? 0);

  return (
    <>
      <SiteHeader user={user} compact />
      <div className="mx-auto grid max-w-7xl gap-6 px-4 pt-6 pb-16 grid-cols-[minmax(0,1fr)] lg:grid-cols-[13rem_minmax(0,1fr)]">
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <Link href={`/toko/${user.store.slug}`} className="mb-4 flex items-center gap-2 rounded-xl bg-abu-50 p-3 hover:bg-abu-100">
            <span className="flex size-9 items-center justify-center rounded-lg bg-gorga-600 text-white"><StoreIcon className="size-5" /></span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold">{user.store.name}</span>
              <span className="text-xs text-ijuk-muted">Lihat halaman toko</span>
            </span>
          </Link>
          <SideNav
            label="Menu penjual"
            items={[
              { href: "/penjual", label: "Ringkasan" },
              { href: "/penjual/pesanan", label: "Pesanan", badge: toHandle },
              { href: "/penjual/produk", label: "Produk" },
              { href: "/penjual/ulasan", label: "Ulasan" },
              { href: "/penjual/toko", label: "Profil toko" },
            ]}
          />
        </aside>
        <main id="konten" className="min-w-0">
          {user.store.status === "SUSPENDED" ? (
            <p className="mb-4 rounded-xl bg-gorga-50 p-4 text-sm text-gorga-800">
              Tokomu sedang dinonaktifkan admin, sehingga produkmu tidak tampil dan tidak bisa dibeli. Pesanan yang sudah dibayar tetap bisa kamu proses.
            </p>
          ) : null}
          {children}
        </main>
      </div>
    </>
  );
}
