"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { send } from "@/lib/client";
import type { OrderDetail } from "@/lib/types";
import { StarIcon } from "./icons";

export function CompleteOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-primary w-full"
      disabled={busy}
      onClick={async () => {
        if (!confirm("Pastikan paket sudah kamu terima dan sesuai. Setelah dikonfirmasi, dana diteruskan ke penjual.")) return;
        setBusy(true);
        await send(`/orders/${orderId}/complete`, { method: "POST" }).catch((e) => alert((e as Error).message));
        router.refresh();
        setBusy(false);
      }}
    >
      Pesanan diterima
    </button>
  );
}

export function ReviewForm({ orderId, item }: { orderId: string; item: OrderDetail["items"][number] }) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="mt-2 rounded-lg bg-abu-50 p-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!rating) return setError("Pilih jumlah bintang dulu");
        setBusy(true);
        setError(null);
        try {
          await send(`/orders/${orderId}/items/${item.id}/review`, { body: { rating, body: body.trim() || undefined } });
          router.refresh();
        } catch (err) {
          setError((err as Error).message);
          setBusy(false);
        }
      }}
    >
      <fieldset>
        <legend className="text-sm font-semibold">Beri ulasan untuk {item.productName}</legend>
        <div className="mt-1 flex" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-label={`${n} bintang`} aria-pressed={rating === n} onMouseEnter={() => setHover(n)} onClick={() => setRating(n)} className="p-0.5">
              <StarIcon className={`size-7 ${n <= (hover || rating) ? "text-emas-500" : "text-abu-200"}`} />
            </button>
          ))}
        </div>
      </fieldset>
      <label htmlFor={`review-${item.id}`} className="sr-only">Tulis ulasan</label>
      <textarea id={`review-${item.id}`} rows={2} maxLength={1000} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Ceritakan kualitas barang dan pengirimannya (opsional)" className="field mt-2 text-sm" />
      {error ? <p className="mt-1 text-sm text-gorga-700">{error}</p> : null}
      <button type="submit" className="btn btn-dark mt-2 px-4 py-2 text-sm" disabled={busy}>{busy ? "Mengirim…" : "Kirim ulasan"}</button>
    </form>
  );
}
