"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { send } from "@/lib/client";
import { rupiah } from "@/lib/format";
import type { AdminVariant } from "@/lib/types";
import { TrashIcon } from "./icons";

function useRun() {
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

export function StoreStatusButton({ id, status, name }: { id: string; status: string; name: string }) {
  const { busy, error, run } = useRun();
  const suspend = status === "ACTIVE";
  return (
    <>
      <button
        type="button"
        disabled={busy}
        className={`btn ${suspend ? "btn-outline" : "btn-primary"} px-3 py-1.5 text-sm`}
        onClick={() => {
          if (suspend && !confirm(`Nonaktifkan ${name}? Semua produknya akan disembunyikan.`)) return;
          void run(() => send(`/admin/stores/${id}/status`, { body: { status: suspend ? "SUSPENDED" : "ACTIVE" } }));
        }}
      >
        {suspend ? "Nonaktifkan" : "Aktifkan lagi"}
      </button>
      {error ? <p role="alert" className="text-xs text-gorga-700">{error}</p> : null}
    </>
  );
}

export function BlockProduct({ id, blocked }: { id: string; blocked: boolean }) {
  const { busy, error, run } = useRun();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  if (blocked) {
    return (
      <button type="button" disabled={busy} className="btn btn-outline px-3 py-1.5 text-sm" onClick={() => run(() => send(`/admin/products/${id}/block`, { body: {} }))}>
        Pulihkan
      </button>
    );
  }
  if (!open) return <button type="button" className="btn btn-quiet px-3 py-1.5 text-sm text-gorga-700" onClick={() => setOpen(true)}>Turunkan</button>;
  return (
    <form className="flex w-full flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); void run(() => send(`/admin/products/${id}/block`, { body: { reason: reason.trim() } })); }}>
      <label className="sr-only" htmlFor={`alasan-${id}`}>Alasan</label>
      <input id={`alasan-${id}`} className="field min-w-0 flex-1 py-1.5 text-sm" required minLength={5} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Alasan, mis. foto melanggar hak cipta" autoFocus />
      <button type="submit" disabled={busy} className="btn btn-dark px-3 py-1.5 text-sm">Turunkan</button>
      <button type="button" className="btn btn-quiet px-3 py-1.5 text-sm" onClick={() => setOpen(false)}>Batal</button>
      {error ? <p role="alert" className="w-full text-xs text-gorga-700">{error}</p> : null}
    </form>
  );
}

export function VoucherToggle({ id, active }: { id: string; active: boolean }) {
  const { busy, run } = useRun();
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" role="switch" checked={active} disabled={busy} className="size-4 accent-gorga-600" onChange={(e) => run(() => send(`/admin/vouchers/${id}`, { method: "PATCH", body: { active: e.target.checked } }))} />
      {active ? "Aktif" : "Nonaktif"}
    </label>
  );
}

/** datetime-local value (local time) → ISO string. */
const iso = (local: string) => new Date(local).toISOString();
const localInput = (date: Date) => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export function VoucherForm() {
  const { busy, error, run } = useRun();
  const [type, setType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const now = new Date();
  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        const num = (k: string) => (f.get(k) ? Number(f.get(k)) : undefined);
        void run(
          () =>
            send("/admin/vouchers", {
              body: {
                code: String(f.get("code")).toUpperCase(),
                description: f.get("description"),
                type,
                value: num("value"),
                maxDiscount: type === "PERCENT" ? num("maxDiscount") : undefined,
                minSpend: num("minSpend") ?? 0,
                quota: num("quota"),
                perUserLimit: num("perUserLimit") ?? 1,
                startsAt: iso(String(f.get("startsAt"))),
                endsAt: iso(String(f.get("endsAt"))),
              },
            }),
          () => form.reset(),
        );
      }}
    >
      <div><label className="label" htmlFor="code">Kode</label><input id="code" name="code" className="field font-mono uppercase" required pattern="[A-Za-z0-9]{4,30}" placeholder="MAULIATE15" /></div>
      <div>
        <span className="label">Jenis potongan</span>
        <div className="flex gap-2">
          {(["PERCENT", "FIXED"] as const).map((t) => (
            <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)} className={`btn flex-1 ${type === t ? "btn-dark" : "btn-outline"}`}>{t === "PERCENT" ? "Persen" : "Nominal"}</button>
          ))}
        </div>
      </div>
      <div className="sm:col-span-2"><label className="label" htmlFor="description">Keterangan</label><input id="description" name="description" className="field" required minLength={5} maxLength={200} placeholder="Diskon 15% untuk semua produk, maks. Rp30.000" /></div>
      <div><label className="label" htmlFor="value">{type === "PERCENT" ? "Persen (%)" : "Potongan (Rp)"}</label><input id="value" name="value" type="number" min={1} max={type === "PERCENT" ? 90 : undefined} className="field" required /></div>
      {type === "PERCENT" ? <div><label className="label" htmlFor="maxDiscount">Maks. potongan (Rp)</label><input id="maxDiscount" name="maxDiscount" type="number" min={1} className="field" /></div> : <div />}
      <div><label className="label" htmlFor="minSpend">Min. belanja (Rp)</label><input id="minSpend" name="minSpend" type="number" min={0} defaultValue={0} className="field" /></div>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="label" htmlFor="quota">Kuota total</label><input id="quota" name="quota" type="number" min={1} className="field" placeholder="Tak terbatas" /></div>
        <div><label className="label" htmlFor="perUserLimit">Per pembeli</label><input id="perUserLimit" name="perUserLimit" type="number" min={1} max={100} defaultValue={1} className="field" required /></div>
      </div>
      <div><label className="label" htmlFor="startsAt">Mulai</label><input id="startsAt" name="startsAt" type="datetime-local" className="field" required suppressHydrationWarning defaultValue={localInput(now)} /></div>
      <div><label className="label" htmlFor="endsAt">Berakhir</label><input id="endsAt" name="endsAt" type="datetime-local" className="field" required suppressHydrationWarning defaultValue={localInput(new Date(now.getTime() + 30 * 86400000))} /></div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button type="submit" className="btn btn-primary" disabled={busy}>Buat voucher</button>
        {error ? <p role="alert" className="text-sm text-gorga-700">{error}</p> : null}
      </div>
    </form>
  );
}

type Pick = AdminVariant & { salePrice: string; quota: string };

export function FlashSaleForm() {
  const { busy, error, run } = useRun();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<AdminVariant[]>([]);
  const [picked, setPicked] = useState<Pick[]>([]);
  const now = new Date();

  useEffect(() => {
    if (q.trim().length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      send<AdminVariant[]>(`/admin/variants?q=${encodeURIComponent(q.trim())}`, { signal: controller.signal }).then(setResults).catch(() => undefined);
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [q]);

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        void run(
          () =>
            send("/admin/flash-sales", {
              body: {
                name: f.get("name"),
                startsAt: iso(String(f.get("startsAt"))),
                endsAt: iso(String(f.get("endsAt"))),
                items: picked.map((p) => ({ variantId: p.id, salePrice: Number(p.salePrice), quota: Number(p.quota) })),
              },
            }),
          () => { form.reset(); setPicked([]); setQ(""); setResults([]); },
        );
      }}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <div><label className="label" htmlFor="fs-name">Nama</label><input id="fs-name" name="name" className="field" required minLength={3} maxLength={80} placeholder="Flash Sale Gajian" /></div>
        <div><label className="label" htmlFor="fs-start">Mulai</label><input id="fs-start" name="startsAt" type="datetime-local" className="field" required suppressHydrationWarning defaultValue={localInput(now)} /></div>
        <div><label className="label" htmlFor="fs-end">Berakhir</label><input id="fs-end" name="endsAt" type="datetime-local" className="field" required suppressHydrationWarning defaultValue={localInput(new Date(now.getTime() + 86400000))} /></div>
      </div>
      <div className="relative">
        <label className="label" htmlFor="fs-q">Tambah produk</label>
        <input id="fs-q" type="search" className="field" value={q} onChange={(e) => { setQ(e.target.value); if (e.target.value.trim().length < 2) setResults([]); }} placeholder="Cari nama produk atau toko" autoComplete="off" />
        {results.length && q.trim().length >= 2 ? (
          <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-auto rounded-xl bg-white p-1 shadow-lg ring-1 ring-abu-200">
            {results.filter((r) => !picked.some((p) => p.id === r.id)).map((r) => (
              <li key={r.id}>
                <button type="button" className="flex w-full justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-abu-50" onClick={() => { setPicked((p) => [...p, { ...r, salePrice: String(Math.round((r.price * 0.8) / 500) * 500), quota: String(Math.min(20, Math.max(1, r.stock))) }]); setQ(""); setResults([]); }}>
                  <span className="min-w-0"><span className="block truncate font-semibold">{r.productName}</span><span className="text-xs text-ijuk-muted">{r.variantName} · {r.storeName} · stok {r.stock}</span></span>
                  <span className="price shrink-0">{rupiah(r.price)}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {picked.length ? (
        <ul className="space-y-2">
          {picked.map((p) => (
            <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_7rem_5rem_2.5rem] items-end gap-2 rounded-lg bg-abu-50 p-3">
              <div className="min-w-0 self-center text-sm"><p className="truncate font-semibold">{p.productName}</p><p className="text-xs text-ijuk-muted">{p.variantName} · normal {rupiah(p.price)}</p></div>
              <div><label className="text-xs text-ijuk-muted" htmlFor={`sp-${p.id}`}>Harga promo</label><input id={`sp-${p.id}`} type="number" min={100} max={p.price - 1} required className="field py-1.5 text-sm" value={p.salePrice} onChange={(e) => setPicked((all) => all.map((x) => (x.id === p.id ? { ...x, salePrice: e.target.value } : x)))} /></div>
              <div><label className="text-xs text-ijuk-muted" htmlFor={`qt-${p.id}`}>Kuota</label><input id={`qt-${p.id}`} type="number" min={1} required className="field py-1.5 text-sm" value={p.quota} onChange={(e) => setPicked((all) => all.map((x) => (x.id === p.id ? { ...x, quota: e.target.value } : x)))} /></div>
              <button type="button" className="btn btn-quiet px-2" aria-label={`Keluarkan ${p.productName}`} onClick={() => setPicked((all) => all.filter((x) => x.id !== p.id))}><TrashIcon className="size-4" /></button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ijuk-muted">Belum ada produk dipilih.</p>
      )}
      <div className="flex items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={busy || !picked.length}>Jadwalkan flash sale</button>
        {error ? <p role="alert" className="text-sm text-gorga-700">{error}</p> : null}
      </div>
    </form>
  );
}

export function DeleteFlashSale({ id, state }: { id: string; state: string }) {
  const { busy, error, run } = useRun();
  return (
    <>
      <button type="button" disabled={busy} className="btn btn-quiet px-3 py-1.5 text-sm text-gorga-700" onClick={() => { if (confirm(state === "live" ? "Hentikan flash sale ini sekarang?" : "Hapus flash sale ini?")) void run(() => send(`/admin/flash-sales/${id}`, { method: "DELETE" })); }}>
        {state === "live" ? "Hentikan" : "Hapus"}
      </button>
      {error ? <p role="alert" className="text-xs text-gorga-700">{error}</p> : null}
    </>
  );
}
