import type { Metadata } from "next";
import { DeleteFlashSale, FlashSaleForm } from "@/components/admin-actions";
import { api } from "@/lib/api";
import { formatDateTime, rupiah } from "@/lib/format";
import type { AdminFlashSale } from "@/lib/types";

export const metadata: Metadata = { title: "Flash sale" };

const STATE = {
  live: { label: "Berlangsung", cls: "bg-gorga-600 text-white" },
  upcoming: { label: "Terjadwal", cls: "bg-emas-100 text-ijuk" },
  ended: { label: "Selesai", cls: "bg-abu-100 text-ijuk-muted" },
};

export default async function AdminFlashSales() {
  const sales = await api<AdminFlashSale[]>("/admin/flash-sales", { next: "/admin/flash-sale" });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Flash sale</h1>
      <section className="panel">
        <h2 className="mb-1 font-bold">Jadwalkan flash sale</h2>
        <p className="mb-4 text-sm text-ijuk-soft">Harga promo harus di bawah harga normal. Kuota dijaga di database sehingga tidak bisa terjual melebihi batas.</p>
        <FlashSaleForm />
      </section>
      {sales.map((s) => (
        <section key={s.id} className="panel">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 font-bold">{s.name} <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${STATE[s.state].cls}`}>{STATE[s.state].label}</span></p>
              <p className="text-sm text-ijuk-muted">{formatDateTime(s.startsAt)} – {formatDateTime(s.endsAt)}</p>
            </div>
            {s.state !== "ended" ? <div className="flex flex-col items-end"><DeleteFlashSale id={s.id} state={s.state} /></div> : null}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-sm">
              <thead className="text-left text-xs text-ijuk-muted"><tr><th className="pb-2 font-semibold">Produk</th><th className="pb-2 text-right font-semibold">Harga promo</th><th className="pb-2 text-right font-semibold">Terjual</th></tr></thead>
              <tbody className="divide-y divide-abu-100">
                {(s.items ?? []).map((i) => (
                  <tr key={`${i.productName}-${i.variantName}`}>
                    <td className="py-2"><span className="font-medium">{i.productName}</span> <span className="text-ijuk-muted">· {i.variantName}</span></td>
                    <td className="py-2 text-right"><span className="price">{rupiah(i.salePrice)}</span> <s className="text-xs text-ijuk-muted">{rupiah(i.originalPrice)}</s></td>
                    <td className="py-2 text-right">{i.sold}/{i.quota}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
