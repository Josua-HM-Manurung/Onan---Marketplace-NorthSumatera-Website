import type { Metadata } from "next";
import { OrderCard } from "@/components/order-bits";
import { OrderTabs } from "@/components/order-tabs";
import { api } from "@/lib/api";
import { ORDER_TABS } from "@/lib/constants";
import type { OrderList } from "@/lib/types";

export const metadata: Metadata = { title: "Pesanan masuk" };

export default async function SellerOrders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const active = ORDER_TABS.some((t) => t.value === status) ? (status ?? "") : "";
  const data = await api<OrderList>(`/seller/orders${active ? `?status=${active}` : ""}`, { next: "/penjual/pesanan" });

  return (
    <div>
      <h1 className="mb-4 text-2xl font-extrabold">Pesanan masuk</h1>
      <OrderTabs base="/penjual/pesanan" active={active} counts={data.counts} />
      {data.orders.length ? (
        <ul className="space-y-3">
          {data.orders.map((order) => (
            <OrderCard key={order.id} order={order} href={`/penjual/pesanan/${order.id}`} perspective="seller" />
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl bg-abu-50 p-10 text-center text-ijuk-soft">Tidak ada pesanan dengan status ini.</p>
      )}
    </div>
  );
}
