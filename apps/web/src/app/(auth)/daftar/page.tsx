import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Daftar" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight">Buat akun</h1>
      <p className="mt-2 mb-8 text-ijuk-soft">Gratis. Kamu bisa langsung belanja, dan membuka toko kapan saja.</p>
      <Suspense>
        <RegisterForm />
      </Suspense>
    </>
  );
}
