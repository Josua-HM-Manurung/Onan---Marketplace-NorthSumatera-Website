import Link from "next/link";
import { ORDER_STATUS } from "@/lib/constants";
import { formatDateTime, rupiah } from "@/lib/format";
import type { OrderDetail, OrderSummary } from "@/lib/types";
import { CheckIcon } from "./icons";
import { ProductImage } from "./product-image";

export function StatusPill({ status }: { status: string }) {
  const meta = ORDER_STATUS[status] ?? { label: status, tone: "bg-abu-100" };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${meta.tone}`}>{meta.label}</span>;
}

/** Order card for buyer and seller lists. */
export function OrderCard({ order, href, perspective }: { order: OrderSummary; href: string; perspective: "buyer" | "seller" }) {
  const first = order.items[0];
  const more = order.items.length - 1;
  return (
    <li className="rounded-xl bg-abu-50">
      <Link href={href} className="block p-4 hover:bg-abu-50/60">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-bold">{perspective === "buyer" ? order.storeName : order.buyerName}</span>
          <span className="flex items-center gap-3">
            <span className="text-ijuk-muted">{formatDateTime(order.createdAt)}</span>
            <StatusPill status={order.status} />
          </span>
        </div>
        <div className="mt-3 flex gap-3">
          <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-abu-100">
            <ProductImage src={first?.image ?? null} alt={first?.productName ?? ""} category="kerajinan" />
          </div>
          <div className="min-w-0 flex-1 text-sm">
            <p className="truncate font-medium">{first?.productName}</p>
            <p className="text-ijuk-muted">{first?.variantName} · {first?.quantity} barang</p>
            {more > 0 ? <p className="text-ijuk-muted">+{more} produk lainnya</p> : null}
          </div>
          <div className="text-right text-sm">
            <p className="text-ijuk-muted">Total</p>
            <p className="price text-lg">{rupiah(order.total)}</p>
          </div>
        </div>
        <p className="mt-2 text-xs text-ijuk-muted">{order.code}</p>
      </Link>
    </li>
  );
}

export function OrderItems({ order }: { order: OrderDetail }) {
  return (
    <ul className="divide-y divide-abu-100">
      {order.items.map((item) => (
        <li key={item.id} className="flex gap-3 py-3">
          <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-abu-100">
            <ProductImage src={item.image} alt={item.productName} category={item.categorySlug ?? "kerajinan"} />
          </div>
          <div className="min-w-0 flex-1 text-sm">
            {item.productSlug ? (
              <Link href={`/produk/${item.productSlug}`} className="font-medium hover:underline">{item.productName}</Link>
            ) : (
              <p className="font-medium">{item.productName}</p>
            )}
            <p className="text-ijuk-muted">{item.variantName}</p>
            <p className="mt-1">
              {item.quantity} × {rupiah(item.price)}
              {item.price < item.originalPrice ? <span className="ml-2 text-xs text-ijuk-muted line-through">{rupiah(item.originalPrice)}</span> : null}
            </p>
          </div>
          <p className="price">{rupiah(item.price * item.quantity)}</p>
        </li>
      ))}
    </ul>
  );
}

export function OrderTotals({ order }: { order: OrderDetail }) {
  return (
    <dl className="space-y-1.5 text-sm">
      <div className="flex justify-between"><dt className="text-ijuk-soft">Subtotal</dt><dd>{rupiah(order.subtotal)}</dd></div>
      <div className="flex justify-between"><dt className="text-ijuk-soft">Ongkir ({order.courier})</dt><dd>{rupiah(order.shippingCost)}</dd></div>
      {order.discount ? <div className="flex justify-between text-hijau-700"><dt>Diskon voucher</dt><dd>−{rupiah(order.discount)}</dd></div> : null}
      <div className="flex justify-between border-t border-abu-100 pt-2 font-bold"><dt>Total</dt><dd className="price text-lg">{rupiah(order.total)}</dd></div>
    </dl>
  );
}

/** Vertical timeline of order events, newest first. */
export function OrderTimeline({ events }: { events: OrderDetail["events"] }) {
  const list = [...events].reverse();
  return (
    <ol className="relative space-y-4 border-l-2 border-abu-200 pl-6">
      {list.map((event, i) => (
        <li key={`${event.status}-${event.createdAt}`} className="relative">
          <span className={`absolute top-0.5 -left-[33px] flex size-4 items-center justify-center rounded-full ring-4 ring-white ${i === 0 ? "bg-gorga-600" : "bg-abu-200"}`}>
            {i === 0 ? <CheckIcon className="size-2.5 text-white" /> : null}
          </span>
          <p className={`text-sm font-semibold ${i === 0 ? "" : "text-ijuk-soft"}`}>{ORDER_STATUS[event.status]?.label ?? event.status}</p>
          {event.note ? <p className="text-sm text-ijuk-soft">{event.note}</p> : null}
          <p className="text-xs text-ijuk-muted">{formatDateTime(event.createdAt)}</p>
        </li>
      ))}
    </ol>
  );
}

export function AddressBlock({ address }: { address: OrderDetail["address"] }) {
  return (
    <p className="text-sm">
      <span className="font-semibold">{address.recipient}</span> ({address.phone})
      <span className="block text-ijuk-soft">{address.street}, {address.district}, {address.city}, {address.province} {address.postalCode}</span>
    </p>
  );
}
