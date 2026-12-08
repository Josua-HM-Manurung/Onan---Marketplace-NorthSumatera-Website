import type { Metadata } from "next";
import Link from "next/link";
import { OrderCard } from "@/components/order-bits";
import { OrderTabs } from "@/components/order-tabs";
import { api, requireSession } from "@/lib/api";
import { ORDER_TABS } from "@/lib/constants";
import type { OrderList } from "@/lib/types";

export const metadata: Metadata = { title: "Pesanan saya" };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireSession("/pesanan");
  const { status } = await searchParams;
  const active = ORDER_TABS.some((t) => t.value === status) ? (status ?? "") : "";
  const data = await api<OrderList>(`/orders${active ? `?status=${active}` : ""}`, { next: "/pesanan" });

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-4 text-2xl font-extrabold">Pesanan saya</h1>
      <OrderTabs base="/pesanan" active={active} counts={data.counts} />
      {data.orders.length ? (
        <ul className="space-y-3">
          {data.orders.map((order) => (
            <OrderCard key={order.id} order={order} href={`/pesanan/${order.id}`} perspective="buyer" />
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl bg-abu-50 p-10 text-center">
          <p className="text-lg font-bold">Belum ada pesanan di sini</p>
          <Link href="/" className="btn btn-primary mt-5">Mulai belanja</Link>
        </div>
      )}
    </div>
  );
}
