import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "@/components/icons";
import { AddressBlock, OrderItems, OrderTimeline, OrderTotals, StatusPill } from "@/components/order-bits";
import { SellerOrderActions } from "@/components/seller-actions";
import { apiOrNull } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { OrderDetail } from "@/lib/types";

export const metadata: Metadata = { title: "Detail pesanan masuk" };

export default async function SellerOrder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = /^[0-9a-f-]{36}$/i.test(id) ? await apiOrNull<OrderDetail>(`/seller/orders/${id}`, { next: `/penjual/pesanan/${id}` }) : null;
  if (!order) notFound();

  return (
    <div>
      <Link href="/penjual/pesanan" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ijuk-soft hover:text-ijuk"><ChevronLeft className="size-4" /> Pesanan masuk</Link>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">{order.code}</h1>
          <p className="text-sm text-ijuk-muted">Dibuat {formatDateTime(order.createdAt)}</p>
        </div>
        <StatusPill status={order.status} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <SellerOrderActions orderId={order.id} status={order.status} />
          {order.status === "CANCELLED" && order.cancelReason ? (
            <p className="rounded-xl bg-abu-100 p-4 text-sm"><span className="font-semibold">Dibatalkan:</span> {order.cancelReason}</p>
          ) : null}
          <section className="rounded-2xl bg-abu-50 px-5 py-3">
            <h2 className="border-b border-abu-100 pb-3 font-bold">Barang dipesan</h2>
            <OrderItems order={order} />
            <div className="border-t border-abu-100 pt-3 pb-2"><OrderTotals order={order} /></div>
          </section>
          {order.note ? <p className="rounded-xl bg-emas-100 p-4 text-sm"><span className="font-semibold">Catatan pembeli:</span> {order.note}</p> : null}
        </div>
        <div className="space-y-4">
          <section className="panel">
            <h2 className="mb-2 font-bold">Pembeli &amp; pengiriman</h2>
            <p className="text-sm font-semibold">{order.buyer.name}</p>
            <p className="text-sm text-ijuk-soft">{order.buyer.email}</p>
            <p className="mt-3 text-sm">{order.courier}</p>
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
