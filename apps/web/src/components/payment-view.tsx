"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { send } from "@/lib/client";
import { formatDateTime, rupiah } from "@/lib/format";
import type { Payment } from "@/lib/types";
import { Countdown } from "./countdown";
import { CheckIcon, ClockIcon, CopyIcon, XIcon } from "./icons";

export function PaymentView({ initial }: { initial: Payment }) {
  const router = useRouter();
  const search = useSearchParams();
  const [payment, setPayment] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function run(name: string, action: () => Promise<Payment | void>) {
    setBusy(name);
    setError(null);
    try {
      const next = await action();
      if (next) setPayment(next);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  // Coming back from Midtrans (or reopening a started payment): ask for the latest status.
  useEffect(() => {
    if (initial.gateway === "midtrans" && initial.status === "PENDING" && (search.get("selesai") || initial.started)) {
      void run("refresh", () => send<Payment>(`/payments/${initial.id}/refresh`, { method: "POST" }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pending = payment.status === "PENDING";

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <section className="overflow-hidden rounded-2xl bg-abu-50">
        <div className={`px-6 py-5 ${pending ? "bg-emas-100" : payment.status === "PAID" ? "bg-hijau-50" : "bg-abu-100"}`}>
          {pending ? (
            <>
              <p className="flex items-center gap-2 font-semibold text-emas-800"><ClockIcon className="size-5" /> Selesaikan pembayaran dalam</p>
              <Countdown to={payment.expiresAt} className="mt-1 block text-4xl font-extrabold text-ijuk" />
              <p className="mt-1 text-sm text-ijuk-soft">Batas waktu {formatDateTime(payment.expiresAt)}. Lewat dari itu pesanan dibatalkan otomatis dan stok dikembalikan.</p>
            </>
          ) : payment.status === "PAID" ? (
            <>
              <p className="flex items-center gap-2 text-xl font-bold text-hijau-700"><CheckIcon className="size-6" /> Pembayaran berhasil</p>
              <p className="mt-1 text-sm text-ijuk-soft">Dibayar {payment.paidAt ? formatDateTime(payment.paidAt) : ""} via {payment.method}. Penjual akan segera memproses pesananmu.</p>
            </>
          ) : (
            <>
              <p className="flex items-center gap-2 text-xl font-bold"><XIcon className="size-6" /> {payment.status === "EXPIRED" ? "Batas waktu pembayaran habis" : payment.status === "CANCELLED" ? "Pembayaran dibatalkan" : "Pembayaran gagal"}</p>
              <p className="mt-1 text-sm text-ijuk-soft">Pesanan dibatalkan dan stok sudah dikembalikan. Kamu bisa memesan ulang dari keranjang atau halaman produk.</p>
            </>
          )}
        </div>
        <div className="space-y-4 px-6 py-5">
          <div className="flex items-baseline justify-between">
            <span className="text-ijuk-soft">Total tagihan</span>
            <span className="price text-3xl">{rupiah(payment.total)}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-ijuk-soft">Kode pembayaran</span>
            <button
              type="button"
              className="flex items-center gap-1.5 font-mono font-semibold"
              onClick={async () => {
                await navigator.clipboard.writeText(payment.code);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              {payment.code} <CopyIcon className="size-4" /> <span className="sr-only">Salin</span>
              {copied ? <span className="text-xs text-hijau-700">tersalin</span> : null}
            </button>
          </div>
          <dl className="space-y-1 border-t border-abu-100 pt-3 text-sm">
            <div className="flex justify-between"><dt className="text-ijuk-soft">Subtotal</dt><dd>{rupiah(payment.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-ijuk-soft">Ongkir</dt><dd>{rupiah(payment.shippingTotal)}</dd></div>
            {payment.discount ? <div className="flex justify-between text-hijau-700"><dt>Voucher {payment.voucherCode}</dt><dd>−{rupiah(payment.discount)}</dd></div> : null}
          </dl>

          {error ? <p role="alert" className="rounded-lg bg-gorga-50 px-3 py-2 text-sm text-gorga-700">{error}</p> : null}

          {pending && payment.gateway === "midtrans" ? (
            <div className="space-y-2">
              <button
                type="button"
                className="btn btn-primary w-full py-3"
                disabled={busy !== null}
                onClick={() =>
                  void run("pay", async () => {
                    const { redirectUrl } = await send<{ redirectUrl: string }>(`/payments/${payment.id}/pay`, { method: "POST" });
                    window.location.href = redirectUrl;
                  })
                }
              >
                {busy === "pay" ? "Membuka Midtrans…" : "Bayar sekarang"}
              </button>
              <p className="text-center text-xs text-ijuk-muted">Pilih QRIS, virtual account, atau e-wallet di halaman Midtrans (mode sandbox: tidak ada uang sungguhan).</p>
              <button type="button" className="btn btn-quiet w-full" disabled={busy !== null} onClick={() => void run("refresh", () => send<Payment>(`/payments/${payment.id}/refresh`, { method: "POST" }))}>
                {busy === "refresh" ? "Memeriksa…" : "Saya sudah bayar, cek status"}
              </button>
            </div>
          ) : null}

          {pending && payment.gateway === "simulation" ? (
            <div className="rounded-xl border border-dashed border-abu-300 bg-abu-50 p-4">
              <p className="text-sm font-semibold text-ijuk">Mode simulasi pembayaran</p>
              <p className="mt-1 text-sm text-ijuk">Midtrans belum dikonfigurasi di server. Gunakan tombol berikut untuk mencoba alur pembayaran.</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" className="btn btn-primary" disabled={busy !== null} onClick={() => void run("ok", () => send<Payment>(`/payments/${payment.id}/simulate`, { body: { result: "success" } }))}>
                  Bayar (simulasi)
                </button>
                <button type="button" className="btn btn-quiet" disabled={busy !== null} onClick={() => void run("fail", () => send<Payment>(`/payments/${payment.id}/simulate`, { body: { result: "failure" } }))}>
                  Simulasikan gagal
                </button>
              </div>
            </div>
          ) : null}

          {pending ? (
            <button
              type="button"
              className="w-full text-center text-sm font-semibold text-ijuk-muted hover:text-gorga-700"
              disabled={busy !== null}
              onClick={() => confirm("Batalkan pesanan ini? Stok dan voucher akan dikembalikan.") && void run("cancel", () => send<Payment>(`/payments/${payment.id}/cancel`, { method: "POST" }))}
            >
              Batalkan pesanan
            </button>
          ) : null}
        </div>
      </section>

      <section className="rounded-2xl bg-abu-50 p-6" aria-labelledby="pesanan-tagihan">
        <h2 id="pesanan-tagihan" className="mb-3 font-bold">Pesanan dalam tagihan ini</h2>
        <ul className="divide-y divide-abu-100">
          {payment.orders.map((order) => (
            <li key={order.id}>
              <Link href={`/pesanan/${order.id}`} className="flex items-center justify-between gap-3 py-3 hover:bg-abu-50">
                <span>
                  <span className="block font-semibold">{order.storeName}</span>
                  <span className="text-xs text-ijuk-muted">{order.code} · {order.itemCount} barang</span>
                </span>
                <span className="price">{rupiah(order.total)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
