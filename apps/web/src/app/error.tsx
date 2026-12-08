"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-lg flex-col items-center justify-center px-6 text-center">
      <div className="gorga-band mb-8 h-3 w-40" aria-hidden />
      <h1 className="text-2xl font-extrabold">Halaman gagal dimuat</h1>
      <p className="mt-2 text-ijuk-soft">Server Onan tidak merespons dengan benar. Pastikan API berjalan, lalu coba lagi.</p>
      {error.digest ? <p className="mt-2 font-mono text-xs text-ijuk-muted">Kode: {error.digest}</p> : null}
      <div className="mt-6 flex gap-3">
        <button type="button" className="btn btn-primary" onClick={reset}>Coba lagi</button>
        <Link href="/" className="btn btn-outline">Ke beranda</Link>
      </div>
    </main>
  );
}
