import type { Metadata } from "next";
import Link from "next/link";
import { DailyBars } from "@/components/bar-chart";
import { StarIcon } from "@/components/icons";
import { Stars } from "@/components/stars";
import { api } from "@/lib/api";
import { relativeTime, rupiah } from "@/lib/format";
import type { SellerDashboard } from "@/lib/types";

export const metadata: Metadata = { title: "Dashboard penjual" };

export default async function SellerHome({ searchParams }: { searchParams: Promise<{ baru?: string }> }) {
  const { baru } = await searchParams;
  const d = await api<SellerDashboard>("/seller/dashboard", { next: "/penjual" });
  const kpis = [
    { label: "Pendapatan 30 hari", value: rupiah(d.totals.revenue30d) },
    { label: "Pesanan 30 hari", value: d.totals.orders30d },
    { label: "Rating toko", value: d.totals.rating || "–", star: true },
    { label: "Produk aktif", value: d.totals.activeProducts },
  ];

  return (
    <div className="space-y-6">
      {baru ? (
        <div className="rounded-xl bg-hijau-50 p-4 text-sm text-hijau-700">
          Toko berhasil dibuka. Langkah berikutnya: <Link href="/penjual/produk/baru" className="font-semibold underline">tambahkan produk pertamamu</Link>.
        </div>
      ) : null}
      <h1 className="text-2xl font-extrabold">Ringkasan toko</h1>

      {d.totals.toProcess || d.totals.toShip ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Link href="/penjual/pesanan?status=diproses" className="flex items-center justify-between rounded-xl bg-gorga-600 p-4 text-white hover:bg-gorga-700">
            <span><span className="block text-sm text-white/80">Perlu diproses</span><span className="text-2xl font-extrabold">{d.totals.toProcess} pesanan</span></span>
            <span className="text-sm font-semibold">Proses</span>
          </Link>
          <Link href="/penjual/pesanan?status=diproses" className="flex items-center justify-between rounded-xl bg-ijuk p-4 text-white">
            <span><span className="block text-sm text-white/70">Siap dikirim</span><span className="text-2xl font-extrabold">{d.totals.toShip} pesanan</span></span>
            <span className="text-sm font-semibold">Input resi</span>
          </Link>
        </div>
      ) : null}

      <dl className="grid grid-cols-2 overflow-hidden rounded-xl bg-abu-50 lg:grid-cols-4">
        {kpis.map((k, i) => (
          <div key={k.label} className={`px-5 py-4 ${i ? "border-abu-100 lg:border-l" : ""}`}>
            <dt className="text-sm text-ijuk-soft">{k.label}</dt>
            <dd className="price mt-1 flex items-center gap-1 text-2xl">{k.star ? <StarIcon className="size-5 text-emas-500" /> : null}{k.value}</dd>
          </div>
        ))}
      </dl>

      <section className="panel" aria-labelledby="grafik">
        <h2 id="grafik" className="mb-3 font-bold">Pendapatan harian, 30 hari terakhir</h2>
        <DailyBars data={d.daily} valueKey="revenue" label="Pendapatan harian 30 hari terakhir" />
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-3">
        <section className="panel">
          <h2 className="mb-3 font-bold">Produk terlaris (30 hari)</h2>
          {d.topProducts.length ? (
            <ol className="space-y-3 text-sm">
              {d.topProducts.map((p, i) => (
                <li key={p.name} className="flex gap-3">
                  <span className="font-display font-extrabold text-gorga-600">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{p.name}</span>
                    <span className="text-ijuk-muted">{p.quantity} terjual · {rupiah(p.revenue)}</span>
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-ijuk-soft">Belum ada penjualan.</p>
          )}
        </section>
        <section className="panel">
          <h2 className="mb-3 font-bold">Stok menipis</h2>
          {d.lowStock.length ? (
            <ul className="space-y-2.5 text-sm">
              {d.lowStock.map((v) => (
                <li key={`${v.productId}-${v.variantName}`}>
                  <Link href={`/penjual/produk/${v.productId}`} className="flex justify-between gap-3 hover:underline">
                    <span className="min-w-0 truncate">{v.productName} <span className="text-ijuk-muted">· {v.variantName}</span></span>
                    <span className={`shrink-0 font-bold ${v.stock === 0 ? "text-gorga-700" : ""}`}>{v.stock === 0 ? "Habis" : `Sisa ${v.stock}`}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ijuk-soft">Semua stok aman.</p>
          )}
        </section>
        <section className="panel">
          <div className="mb-3 flex justify-between"><h2 className="font-bold">Ulasan terbaru</h2><Link href="/penjual/ulasan" className="text-sm font-semibold text-gorga-700 hover:underline">Semua</Link></div>
          <ul className="space-y-3 text-sm">
            {d.recentReviews.map((r) => (
              <li key={r.id}>
                <p className="flex items-center gap-2"><Stars value={r.rating} className="size-3.5" /> <span className="text-xs text-ijuk-muted">{relativeTime(r.createdAt)}</span></p>
                <p className="truncate text-ijuk-soft">{r.productName}</p>
                {r.body ? <p className="line-clamp-2">{r.body}</p> : null}
                {!r.replied ? <p className="text-xs font-semibold text-gorga-700">Belum dibalas</p> : null}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
