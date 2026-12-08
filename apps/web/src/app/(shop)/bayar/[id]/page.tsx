import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PaymentView } from "@/components/payment-view";
import { apiOrNull, requireSession } from "@/lib/api";
import type { Payment } from "@/lib/types";

export const metadata: Metadata = { title: "Pembayaran" };

export default async function PaymentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireSession(`/bayar/${id}`);
  const payment = /^[0-9a-f-]{36}$/i.test(id) ? await apiOrNull<Payment>(`/payments/${id}`, { next: `/bayar/${id}` }) : null;
  if (!payment) notFound();
  return (
    <>
      <h1 className="mx-auto mb-5 max-w-2xl text-2xl font-extrabold">Pembayaran</h1>
      <Suspense>
        <PaymentView initial={payment} />
      </Suspense>
    </>
  );
}
