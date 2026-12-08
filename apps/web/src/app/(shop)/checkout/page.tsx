import type { Metadata } from "next";
import Link from "next/link";
import { CheckoutView } from "@/components/checkout-view";
import { cookies } from "next/headers";
import { api, requireSession } from "@/lib/api";
import { API_URL, SESSION_COOKIE } from "@/lib/constants";
import type { Address, Quote } from "@/lib/types";

export const metadata: Metadata = { title: "Checkout" };

/** The quote endpoint is a POST, so it's called directly here rather than through api(). */
async function initialQuote(): Promise<{ quote: Quote | null; error: string | null }> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const response = await fetch(`${API_URL}/checkout/quote`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: "{}",
    cache: "no-store",
  });
  const body = (await response.json().catch(() => ({}))) as Quote & { message?: string };
  return response.ok ? { quote: body, error: null } : { quote: null, error: body.message ?? "Checkout tidak bisa dimuat" };
}

export default async function CheckoutPage() {
  await requireSession("/checkout");
  const [{ quote, error }, addresses] = await Promise.all([initialQuote(), api<Address[]>("/addresses", { next: "/checkout" })]);

  return (
    <>
      <h1 className="mb-5 text-2xl font-extrabold">Checkout</h1>
      {quote ? (
        <CheckoutView initialQuote={quote} addresses={addresses} />
      ) : (
        <div className="rounded-2xl bg-abu-50 p-10 text-center">
          <p className="text-lg font-bold">{error}</p>
          <Link href="/keranjang" className="btn btn-primary mt-5">Kembali ke keranjang</Link>
        </div>
      )}
    </>
  );
}
