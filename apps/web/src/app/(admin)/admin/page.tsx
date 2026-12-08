import type { Metadata } from "next";
import Link from "next/link";
import { DailyBars } from "@/components/bar-chart";
import { api } from "@/lib/api";
import { rupiah } from "@/lib/format";
import type { AdminOverview } from "@/lib/types";

export const metadata: Metadata = { title: "Panel admin" };

export default async function AdminHome() {
  const d = await api<AdminOverview>("/admin/overview", { next: "/admin" });
  const kpis = [
    { label: "Nilai transaksi 30 hari", value: rupiah(d.totals.gmv30d) },
    { label: "Pesanan dibayar 30 hari", value: d.totals.orders30d },
    { label: "Toko aktif", value: d.totals.stores },
    { label: "Produk aktif", value: d.totals.products },
    { label: "Pengguna", value: d.totals.users },
    { label: "Menunggu pembayaran", value: d.totals.pendingPayments },
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Ringkasan marketplace</h1>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-abu-200 ring-1 ring-abu-200 md:grid-cols-3">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white px-5 py-4">
            <dt className="text-sm text-ijuk-soft">{k.label}</dt>
            <dd className="price mt-1 text-2xl">{k.value}</dd>
          </div>
        ))}
      </dl>
      <section className="panel">
        <h2 className="mb-3 font-bold">Nilai transaksi harian, 30 hari terakhir</h2>
        <DailyBars data={d.daily} valueKey="gmv" label="Nilai transaksi harian 30 hari terakhir" />
      </section>
      <section className="panel">
        <h2 className="mb-3 font-bold">Toko dengan transaksi terbesar</h2>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-ijuk-muted"><tr><th className="pb-2 font-semibold">Toko</th><th className="pb-2 text-right font-semibold">Pesanan</th><th className="pb-2 text-right font-semibold">Nilai</th></tr></thead>
          <tbody className="divide-y divide-abu-100">
            {d.topStores.map((s) => (
              <tr key={s.slug}>
                <td className="py-2"><Link href={`/toko/${s.slug}`} className="font-semibold hover:underline">{s.name}</Link></td>
                <td className="py-2 text-right">{s.orders}</td>
                <td className="price py-2 text-right">{rupiah(s.gmv)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
