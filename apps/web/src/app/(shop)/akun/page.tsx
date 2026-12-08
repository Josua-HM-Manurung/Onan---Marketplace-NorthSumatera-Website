import type { Metadata } from "next";
import { AddressBook, ProfileForm } from "@/components/account-view";
import { api, requireSession } from "@/lib/api";
import type { Address } from "@/lib/types";

export const metadata: Metadata = { title: "Akun saya" };

export default async function AccountPage() {
  const user = await requireSession("/akun");
  const addresses = await api<Address[]>("/addresses", { next: "/akun" });
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-extrabold">Akun saya</h1>
      <section className="panel" aria-labelledby="profil">
        <h2 id="profil" className="mb-1 font-bold">Profil</h2>
        <p className="mb-4 text-sm text-ijuk-muted">{user.email}</p>
        <ProfileForm user={user} />
      </section>
      <section id="alamat" className="panel" aria-labelledby="alamat-judul">
        <h2 id="alamat-judul" className="mb-4 font-bold">Alamat pengiriman</h2>
        <AddressBook initial={addresses} />
      </section>
    </div>
  );
}
