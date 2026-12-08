import type { Metadata } from "next";
import { VoucherForm, VoucherToggle } from "@/components/admin-actions";
import { api } from "@/lib/api";
import { formatShortDate, rupiah } from "@/lib/format";
import type { AdminVoucher } from "@/lib/types";

export const metadata: Metadata = { title: "Voucher" };

function rule(v: AdminVoucher) {
  const amount = v.type === "PERCENT" ? `${v.value}%${v.maxDiscount ? ` maks. ${rupiah(v.maxDiscount)}` : ""}` : rupiah(v.value);
  return `${amount}${v.minSpend ? `, min. belanja ${rupiah(v.minSpend)}` : ""}`;
}

export default async function AdminVouchers() {
  const vouchers = await api<AdminVoucher[]>("/admin/vouchers", { next: "/admin/voucher" });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Voucher</h1>
      <ul className="divide-y divide-abu-100 overflow-hidden rounded-xl bg-abu-50">
        {vouchers.map((v) => {
          const expired = new Date(v.endsAt) < new Date();
          return (
            <li key={v.id} className="flex flex-wrap items-center gap-4 p-4">
              <span className="rounded-lg border-2 border-dashed border-gorga-300 bg-gorga-50 px-3 py-1.5 font-mono font-bold text-gorga-700">{v.code}</span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{rule(v)}</p>
                <p className="text-sm text-ijuk-soft">{v.description}</p>
                <p className="text-xs text-ijuk-muted">
                  Terpakai {v.used}{v.quota ? ` dari ${v.quota}` : ""} · {v.perUserLimit}× per pembeli · {formatShortDate(v.startsAt)} – {formatShortDate(v.endsAt)}{expired ? " (berakhir)" : ""}
                </p>
              </div>
              <VoucherToggle id={v.id} active={v.active} />
            </li>
          );
        })}
      </ul>
      <section className="panel">
        <h2 className="mb-4 font-bold">Buat voucher baru</h2>
        <VoucherForm />
      </section>
    </div>
  );
}
