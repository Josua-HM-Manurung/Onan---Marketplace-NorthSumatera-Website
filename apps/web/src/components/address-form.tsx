"use client";

import { useState } from "react";
import { send } from "@/lib/client";
import { PROVINCES } from "@/lib/constants";
import type { Address } from "@/lib/types";

export function AddressForm({ address, onSaved, onCancel }: { address?: Address; onSaved: (address: Address) => void; onCancel?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={async (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
        setBusy(true);
        setError(null);
        try {
          const saved = await send<Address>(address ? `/addresses/${address.id}` : "/addresses", {
            method: address ? "PATCH" : "POST",
            body: { ...data, isDefault: data.isDefault === "on" },
          });
          onSaved(saved);
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <div>
        <label className="label" htmlFor="label">Label alamat</label>
        <input id="label" name="label" required maxLength={40} defaultValue={address?.label ?? "Rumah"} className="field" />
      </div>
      <div>
        <label className="label" htmlFor="recipient">Nama penerima</label>
        <input id="recipient" name="recipient" required maxLength={120} defaultValue={address?.recipient} autoComplete="name" className="field" />
      </div>
      <div>
        <label className="label" htmlFor="phone">Nomor HP</label>
        <input id="phone" name="phone" required type="tel" defaultValue={address?.phone} placeholder="081234567890" autoComplete="tel" className="field" />
      </div>
      <div>
        <label className="label" htmlFor="province">Provinsi</label>
        <select id="province" name="province" required defaultValue={address?.province ?? ""} className="field">
          <option value="" disabled>Pilih provinsi</option>
          {PROVINCES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="city">Kota/kabupaten</label>
        <input id="city" name="city" required maxLength={80} defaultValue={address?.city} className="field" />
      </div>
      <div>
        <label className="label" htmlFor="district">Kecamatan</label>
        <input id="district" name="district" required maxLength={80} defaultValue={address?.district} className="field" />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="street">Alamat lengkap</label>
        <textarea id="street" name="street" required rows={2} maxLength={300} defaultValue={address?.street} placeholder="Nama jalan, nomor rumah, RT/RW, patokan" autoComplete="street-address" className="field" />
      </div>
      <div>
        <label className="label" htmlFor="postalCode">Kode pos</label>
        <input id="postalCode" name="postalCode" required inputMode="numeric" pattern="[0-9]{5}" maxLength={5} defaultValue={address?.postalCode} autoComplete="postal-code" className="field" />
      </div>
      <label className="flex items-center gap-2 self-end pb-2 text-sm">
        <input type="checkbox" name="isDefault" defaultChecked={address?.isDefault} className="size-4 accent-gorga-600" /> Jadikan alamat utama
      </label>
      {error ? <p role="alert" className="text-sm text-gorga-700 sm:col-span-2">{error}</p> : null}
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Menyimpan…" : "Simpan alamat"}</button>
        {onCancel ? <button type="button" className="btn btn-quiet" onClick={onCancel}>Batal</button> : null}
      </div>
    </form>
  );
}
