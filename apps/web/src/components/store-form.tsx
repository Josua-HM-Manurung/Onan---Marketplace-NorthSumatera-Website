"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { send } from "@/lib/client";
import { PROVINCES } from "@/lib/constants";
import type { SellerStore } from "@/lib/types";

/** Open a new store, or edit the current one. */
export function StoreForm({ store }: { store?: SellerStore }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        setBusy(true);
        setMessage(null);
        try {
          await send("/seller/store", { method: store ? "PATCH" : "POST", body: data });
          if (store) {
            setMessage({ ok: true, text: "Profil toko disimpan" });
            router.refresh();
          } else {
            router.push("/penjual?baru=1");
            router.refresh();
          }
        } catch (err) {
          setMessage({ ok: false, text: (err as Error).message });
        } finally {
          setBusy(false);
        }
      }}
    >
      <div>
        <label htmlFor="sname" className="label">Nama toko</label>
        <input id="sname" name="name" required minLength={3} maxLength={80} defaultValue={store?.name} placeholder="mis. Tenun Boru Toba" className="field" />
      </div>
      <div>
        <label htmlFor="stagline" className="label">Slogan singkat <span className="font-normal text-ijuk-muted">(opsional)</span></label>
        <input id="stagline" name="tagline" maxLength={160} defaultValue={store?.tagline ?? ""} placeholder="Satu kalimat tentang tokomu" className="field" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="sprovince" className="label">Provinsi asal pengiriman</label>
          <select id="sprovince" name="province" required defaultValue={store?.province ?? "Sumatera Utara"} className="field">
            {PROVINCES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="scity" className="label">Kota/kabupaten</label>
          <input id="scity" name="city" required minLength={2} maxLength={80} defaultValue={store?.city} placeholder="mis. Toba" className="field" />
        </div>
      </div>
      <div>
        <label htmlFor="sdesc" className="label">Tentang toko <span className="font-normal text-ijuk-muted">(opsional)</span></label>
        <textarea id="sdesc" name="description" rows={4} maxLength={2000} defaultValue={store?.description ?? ""} className="field" />
      </div>
      {message ? <p role="status" className={`text-sm ${message.ok ? "text-hijau-700" : "text-gorga-700"}`}>{message.text}</p> : null}
      <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Menyimpan…" : store ? "Simpan perubahan" : "Buka toko"}</button>
    </form>
  );
}
