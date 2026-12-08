import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Masuk" };

export default function LoginPage() {
  const showDemo = process.env.NODE_ENV !== "production" || process.env.SHOW_DEMO_LOGIN === "true";
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight">Masuk ke Onan</h1>
      <p className="mt-2 mb-8 text-ijuk-soft">Lanjutkan belanja atau kelola tokomu.</p>
      <Suspense>
        <LoginForm demoPassword={showDemo ? (process.env.DEMO_PASSWORD ?? "horas123") : null} />
      </Suspense>
    </>
  );
}
