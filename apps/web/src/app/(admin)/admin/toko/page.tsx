import type { Metadata } from "next";
import Link from "next/link";
import { StoreStatusButton } from "@/components/admin-actions";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { AdminStore } from "@/lib/types";

export const metadata: Metadata = { title: "Kelola toko" };

export default async function AdminStores() {
  const stores = await api<AdminStore[]>("/admin/stores", { next: "/admin/toko" });
  return (
    <div>
      <h1 className="mb-1 text-2xl font-extrabold">Toko</h1>
      <p className="mb-5 text-sm text-ijuk-soft">Toko yang dinonaktifkan tidak tampil di pencarian dan produknya tidak bisa dibeli. Pesanan berjalan tetap bisa diproses.</p>
      <ul className="divide-y divide-abu-100 overflow-hidden rounded-xl bg-abu-50">
        {stores.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-4 p-4">
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2">
                <Link href={`/toko/${s.slug}`} className="font-semibold hover:underline">{s.name}</Link>
                {s.status === "SUSPENDED" ? <span className="rounded bg-gorga-50 px-1.5 py-0.5 text-xs font-semibold text-gorga-700">Nonaktif</span> : null}
              </p>
              <p className="text-sm text-ijuk-soft">{s.city}, {s.province} · {s.ownerName} ({s.ownerEmail})</p>
              <p className="text-xs text-ijuk-muted">{s.productCount} produk aktif · {s.orderCount} pesanan · bergabung {formatDate(s.createdAt)}</p>
            </div>
            <div className="flex flex-col items-end gap-1"><StoreStatusButton id={s.id} status={s.status} name={s.name} /></div>
          </li>
        ))}
      </ul>
    </div>
  );
}
