import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";
import { api, requireSession } from "@/lib/api";
import type { Cart } from "@/lib/types";

export const metadata: Metadata = { title: "Keranjang" };

export default async function CartPage() {
  await requireSession("/keranjang");
  const cart = await api<Cart>("/cart", { next: "/keranjang" });
  return (
    <>
      <h1 className="mb-5 text-2xl font-extrabold">Keranjang</h1>
      <CartView initial={cart} />
    </>
  );
}
