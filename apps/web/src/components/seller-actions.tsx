"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { send } from "@/lib/client";

function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: () => Promise<unknown>, after?: () => void) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      after?.();
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

/** Process / ship / cancel controls for one store order, shown according to its status. */
export function SellerOrderActions({ orderId, status }: { orderId: string; status: string }) {
  const { busy, error, run } = useAction();
  const [mode, setMode] = useState<"ship" | "cancel" | null>(null);
  const [value, setValue] = useState("");

  if (status !== "PAID" && status !== "PROCESSING") return null;

  return (
    <section className="panel">
      <h2 className="font-bold">{status === "PAID" ? "Pesanan baru dibayar" : "Siap dikirim"}</h2>
      <p className="mt-1 text-sm text-ijuk-soft">
        {status === "PAID" ? "Terima pesanan untuk mulai mengemas, atau langsung input resi jika sudah dikirim." : "Masukkan nomor resi dari kurir setelah paket diserahkan."}
      </p>
      {mode === null ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {status === "PAID" ? (
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => run(() => send(`/seller/orders/${orderId}/process`, { method: "POST" }))}>
              Terima &amp; kemas
            </button>
          ) : null}
          <button type="button" className={`btn ${status === "PAID" ? "btn-outline" : "btn-primary"}`} onClick={() => { setMode("ship"); setValue(""); }}>Input resi</button>
          <button type="button" className="btn btn-quiet text-gorga-700" onClick={() => { setMode("cancel"); setValue(""); }}>Tolak pesanan</button>
        </div>
      ) : (
        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void run(
              () => send(`/seller/orders/${orderId}/${mode}`, { body: mode === "ship" ? { trackingNumber: value.trim() } : { reason: value.trim() } }),
              () => setMode(null),
            );
          }}
        >
          <div>
            <label className="label" htmlFor="aksi">{mode === "ship" ? "Nomor resi" : "Alasan pembatalan"}</label>
            {mode === "ship" ? (
              <input id="aksi" className="field font-mono" required minLength={6} maxLength={60} value={value} onChange={(e) => setValue(e.target.value)} placeholder="Mis. JNT0012345678" autoFocus />
            ) : (
              <textarea id="aksi" className="field" required minLength={5} maxLength={300} rows={3} value={value} onChange={(e) => setValue(e.target.value)} placeholder="Mis. Stok ternyata rusak saat dicek" autoFocus />
            )}
            {mode === "cancel" ? <p className="mt-1 text-xs text-ijuk-muted">Dana pembeli dikembalikan penuh dan stok dipulihkan.</p> : null}
          </div>
          <div className="flex gap-2">
            <button type="submit" className={`btn ${mode === "cancel" ? "btn-dark" : "btn-primary"}`} disabled={busy}>{mode === "ship" ? "Kirim pesanan" : "Batalkan pesanan"}</button>
            <button type="button" className="btn btn-quiet" onClick={() => setMode(null)}>Kembali</button>
          </div>
        </form>
      )}
      {error ? <p role="alert" className="mt-3 text-sm text-gorga-700">{error}</p> : null}
    </section>
  );
}

export function ReplyForm({ reviewId, current }: { reviewId: string; current: string | null }) {
  const { busy, error, run } = useAction();
  const [open, setOpen] = useState(!current);
  const [value, setValue] = useState(current ?? "");
  if (!open) {
    return <button type="button" className="mt-2 text-sm font-semibold text-gorga-700 hover:underline" onClick={() => setOpen(true)}>Ubah balasan</button>;
  }
  return (
    <form
      className="mt-3"
      onSubmit={(e) => {
        e.preventDefault();
        void run(() => send(`/seller/reviews/${reviewId}/reply`, { body: { reply: value.trim() } }), () => setOpen(false));
      }}
    >
      <label className="sr-only" htmlFor={`balas-${reviewId}`}>Balasan untuk ulasan ini</label>
      <textarea id={`balas-${reviewId}`} className="field" rows={2} required minLength={2} maxLength={1000} value={value} onChange={(e) => setValue(e.target.value)} placeholder="Tulis balasan yang ramah, mis. Mauliate godang sudah belanja!" />
      <div className="mt-2 flex items-center gap-2">
        <button type="submit" className="btn btn-primary" disabled={busy}>{current ? "Simpan balasan" : "Balas"}</button>
        {current ? <button type="button" className="btn btn-quiet" onClick={() => { setOpen(false); setValue(current); }}>Batal</button> : null}
        {error ? <p role="alert" className="text-sm text-gorga-700">{error}</p> : null}
      </div>
    </form>
  );
}
