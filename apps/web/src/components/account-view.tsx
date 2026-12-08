"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { send } from "@/lib/client";
import type { Address, SessionUser } from "@/lib/types";
import { AddressForm } from "./address-form";
import { PinIcon } from "./icons";

export function ProfileForm({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        try {
          await send("/auth/me", { method: "PATCH", body: { name: data.name, ...(data.phone ? { phone: data.phone } : {}) } });
          setStatus("Profil disimpan");
          router.refresh();
        } catch (err) {
          setStatus((err as Error).message);
        }
      }}
    >
      <div>
        <label htmlFor="pname" className="label">Nama</label>
        <input id="pname" name="name" defaultValue={user.name} required minLength={2} maxLength={120} className="field" />
      </div>
      <div>
        <label htmlFor="pphone" className="label">Nomor HP</label>
        <input id="pphone" name="phone" type="tel" defaultValue={user.phone ?? ""} placeholder="081234567890" className="field" />
      </div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button type="submit" className="btn btn-dark">Simpan profil</button>
        {status ? <p role="status" className="text-sm text-ijuk-soft">{status}</p> : null}
      </div>
    </form>
  );
}

export function AddressBook({ initial }: { initial: Address[] }) {
  const [addresses, setAddresses] = useState(initial);
  const [editing, setEditing] = useState<string | "new" | null>(initial.length ? null : "new");

  async function reload() {
    setAddresses(await send<Address[]>("/addresses"));
  }

  return (
    <div className="space-y-3">
      {addresses.map((address) =>
        editing === address.id ? (
          <div key={address.id} className="rounded-xl border border-gorga-200 p-4">
            <AddressForm address={address} onSaved={() => (setEditing(null), void reload())} onCancel={() => setEditing(null)} />
          </div>
        ) : (
          <div key={address.id} className={`flex gap-3 rounded-xl border p-4 ${address.isDefault ? "border-gorga-200 bg-gorga-50/50" : "border-abu-200"}`}>
            <PinIcon className="mt-0.5 size-5 shrink-0 text-gorga-600" />
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-semibold">
                {address.label} {address.isDefault ? <span className="ml-1 rounded bg-gorga-600 px-1.5 py-0.5 text-[11px] text-white">Utama</span> : null}
              </p>
              <p>{address.recipient} · {address.phone}</p>
              <p className="text-ijuk-soft">{address.street}, {address.district}, {address.city}, {address.province} {address.postalCode}</p>
            </div>
            <div className="flex shrink-0 flex-col gap-1 text-sm">
              <button type="button" className="font-semibold text-gorga-700 hover:underline" onClick={() => setEditing(address.id)}>Ubah</button>
              <button
                type="button"
                className="text-ijuk-muted hover:underline"
                onClick={async () => {
                  if (!confirm(`Hapus alamat "${address.label}"?`)) return;
                  await send(`/addresses/${address.id}`, { method: "DELETE" });
                  await reload();
                }}
              >
                Hapus
              </button>
            </div>
          </div>
        ),
      )}
      {editing === "new" ? (
        <div className="rounded-xl border border-gorga-200 p-4">
          <AddressForm onSaved={() => (setEditing(null), void reload())} onCancel={addresses.length ? () => setEditing(null) : undefined} />
        </div>
      ) : (
        <button type="button" className="btn btn-outline" onClick={() => setEditing("new")}>Tambah alamat</button>
      )}
    </div>
  );
}
