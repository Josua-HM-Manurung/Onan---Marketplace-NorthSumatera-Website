import type { Metadata } from "next";
import Link from "next/link";
import { ReplyForm } from "@/components/seller-actions";
import { Stars } from "@/components/stars";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { SellerReview } from "@/lib/types";

export const metadata: Metadata = { title: "Ulasan pembeli" };

export default async function SellerReviews() {
  const reviews = await api<SellerReview[]>("/seller/reviews", { next: "/penjual/ulasan" });
  const pending = reviews.filter((r) => !r.sellerReply).length;

  return (
    <div>
      <h1 className="text-2xl font-extrabold">Ulasan pembeli</h1>
      <p className="mb-5 text-sm text-ijuk-soft">{reviews.length} ulasan{pending ? `, ${pending} belum dibalas` : ""}. Balasanmu tampil di halaman produk.</p>
      {reviews.length ? (
        <ul className="space-y-3">
          {reviews.map((r) => (
            <li key={r.id} className="panel">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link href={`/produk/${r.productSlug}`} className="min-w-0 truncate font-semibold hover:underline">{r.productName}</Link>
                <span className="text-xs text-ijuk-muted">{formatDate(r.createdAt)}</span>
              </div>
              <p className="mt-1 flex items-center gap-2 text-sm"><Stars value={r.rating} className="size-4" /> <span className="text-ijuk-soft">{r.buyerName} · {r.variantName}</span></p>
              {r.body ? <p className="mt-2">{r.body}</p> : <p className="mt-2 text-sm text-ijuk-muted">Tanpa komentar.</p>}
              {r.sellerReply ? <p className="mt-3 border-l-2 border-gorga-600 pl-3 text-sm text-ijuk-soft"><span className="font-semibold text-ijuk">Balasanmu:</span> {r.sellerReply}</p> : null}
              <ReplyForm reviewId={r.id} current={r.sellerReply} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl bg-abu-50 p-10 text-center text-ijuk-soft">Belum ada ulasan. Ulasan muncul setelah pembeli menyelesaikan pesanan.</p>
      )}
    </div>
  );
}
