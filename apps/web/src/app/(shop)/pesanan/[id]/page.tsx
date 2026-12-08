import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CompleteOrderButton, ReviewForm } from "@/components/buyer-order-actions";
import { ChevronLeft, StoreIcon } from "@/components/icons";
import { AddressBlock, OrderItems, OrderTimeline, OrderTotals, StatusPill } from "@/components/order-bits";
import { Stars } from "@/components/stars";
import { apiOrNull, requireSession } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { OrderDetail } from "@/lib/types";

export const metadata: Metadata = { title: "Detail pesanan" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireSession(`/pesanan/${id}`);
  const order = /^[0-9a-f-]{36}$/i.test(id) ? await apiOrNull<OrderDetail>(`/orders/${id}`, { next: `/pesanan/${id}` }) : null;
  if (!order) notFound();
  const unreviewed = order.status === "COMPLETED" ? order.items.filter((i) => !i.review && i.productSlug) : [];

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/pesanan" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ijuk-soft hover:text-ijuk">
        <ChevronLeft className="size-4" /> Pesanan saya
      </Link>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Detail pesanan</h1>
          <p className="text-sm text-ijuk-muted">{order.code} · dibuat {formatDateTime(order.createdAt)}</p>
        </div>
        <StatusPill status={order.status} />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          {order.status === "AWAITING_PAYMENT" ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emas-100 p-4">
              <p className="text-sm">Selesaikan pembayaran sebelum {formatDateTime(order.paymentExpiresAt)}.</p>
              <Link href={`/bayar/${order.paymentId}`} className="btn btn-primary">Bayar sekarang</Link>
            </div>
          ) : null}
          {order.status === "CANCELLED" && order.cancelReason ? (
            <p className="rounded-xl bg-abu-100 p-4 text-sm"><span className="font-semibold">Dibatalkan:</span> {order.cancelReason}</p>
          ) : null}
          <section className="rounded-2xl bg-abu-50 px-5 py-3">
            <Link href={`/toko/${order.store.slug}`} className="flex items-center gap-2 border-b border-abu-100 pb-3 font-bold hover:underline">
              <StoreIcon className="size-5" /> {order.store.name}
            </Link>
            <OrderItems order={order} />
            {order.items.filter((i) => i.review).map((item) => (
              <div key={item.id} className="mb-2 rounded-lg bg-abu-50 p-3 text-sm">
                <p className="flex items-center gap-2 font-semibold">Ulasanmu untuk {item.productName} <Stars value={item.review!.rating} className="size-3.5" /></p>
                {item.review!.body ? <p className="text-ijuk-soft">{item.review!.body}</p> : null}
                {item.review!.sellerReply ? <p className="mt-1 border-l-2 border-gorga-600 pl-2 text-ijuk-soft">Penjual: {item.review!.sellerReply}</p> : null}
              </div>
            ))}
            {unreviewed.map((item) => (
              <ReviewForm key={item.id} orderId={order.id} item={item} />
            ))}
            <div className="border-t border-abu-100 pt-3 pb-2">
              <OrderTotals order={order} />
            </div>
          </section>
          {order.note ? <p className="rounded-xl bg-abu-50 p-4 text-sm"><span className="font-semibold">Catatanmu:</span> {order.note}</p> : null}
        </div>

        <div className="space-y-4">
          {order.status === "SHIPPED" ? (
            <div className="rounded-xl bg-abu-50 p-4">
              <p className="text-sm">Sudah menerima paketnya?</p>
              <div className="mt-3"><CompleteOrderButton orderId={order.id} /></div>
              <p className="mt-2 text-xs text-ijuk-muted">Pesanan selesai otomatis 7 hari setelah dikirim.</p>
            </div>
          ) : null}
          <section className="panel">
            <h2 className="mb-2 font-bold">Pengiriman</h2>
            <p className="text-sm">{order.courier}</p>
            {order.trackingNumber ? <p className="mt-1 text-sm">No. resi: <span className="font-mono font-semibold">{order.trackingNumber}</span></p> : null}
            <div className="mt-3"><AddressBlock address={order.address} /></div>
          </section>
          <section className="panel">
            <h2 className="mb-4 font-bold">Riwayat status</h2>
            <OrderTimeline events={order.events} />
          </section>
        </div>
      </div>
    </div>
  );
}
