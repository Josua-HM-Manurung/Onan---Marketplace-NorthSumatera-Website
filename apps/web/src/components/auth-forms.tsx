"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

async function submit(action: "login" | "register", body: Record<string, string>) {
  const response = await fetch(`/api/auth/${action}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = (await response.json().catch(() => ({}))) as { message?: string | string[] };
  if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message[0] : (data.message ?? "Gagal masuk"));
}

/** Only same-site paths are allowed as the return target. */
function nextPath(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}

function ErrorNote({ message }: { message: string | null }) {
  return message ? <p role="alert" className="rounded-lg bg-gorga-50 px-4 py-3 text-sm font-medium text-gorga-700">{message}</p> : null;
}

const DEMO = [
  { label: "Pembeli", email: "pembeli@onan.local", hint: "keranjang, pesanan, ulasan" },
  { label: "Penjual", email: "penjual@onan.local", hint: "dashboard toko" },
  { label: "Admin", email: "admin@onan.local", hint: "moderasi, voucher" },
];

export function LoginForm({ demoPassword }: { demoPassword: string | null }) {
  const router = useRouter();
  const search = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function login(credentials: { email: string; password: string }) {
    setBusy(true);
    setError(null);
    try {
      await submit("login", credentials);
      router.replace(nextPath(search.get("lanjut")));
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void login({ email, password });
        }}
      >
        <ErrorNote message={error} />
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" autoComplete="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input id="password" type="password" autoComplete="current-password" required className="field" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button type="submit" className="btn btn-primary w-full py-3" disabled={busy}>{busy ? "Memeriksa…" : "Masuk"}</button>
      </form>
      {demoPassword ? (
        <div className="rounded-xl border border-dashed border-abu-200 bg-abu-50 p-4">
          <p className="text-sm font-semibold">Coba dengan akun demo</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {DEMO.map((account) => (
              <button key={account.email} type="button" disabled={busy} onClick={() => void login({ email: account.email, password: demoPassword })} className="rounded-lg bg-white px-3 py-2 text-left ring-1 ring-abu-200 hover:ring-gorga-200">
                <span className="block text-sm font-bold">{account.label}</span>
                <span className="block text-xs text-ijuk-muted">{account.hint}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <p className="text-center text-sm text-ijuk-soft">
        Belum punya akun? <Link href={`/daftar${search.get("lanjut") ? `?lanjut=${encodeURIComponent(search.get("lanjut")!)}` : ""}`} className="font-semibold text-gorga-700 hover:underline">Daftar gratis</Link>
      </p>
    </div>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const search = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setBusy(true);
        setError(null);
        try {
          const phone = String(data.get("phone") ?? "").trim();
          await submit("register", { name: String(data.get("name")), email: String(data.get("email")), password: String(data.get("password")), ...(phone ? { phone } : {}) });
          router.replace(nextPath(search.get("lanjut")));
          router.refresh();
        } catch (e) {
          setError((e as Error).message);
          setBusy(false);
        }
      }}
    >
      <ErrorNote message={error} />
      <div>
        <label htmlFor="name" className="label">Nama lengkap</label>
        <input id="name" name="name" autoComplete="name" required minLength={2} maxLength={120} className="field" />
      </div>
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="field" />
      </div>
      <div>
        <label htmlFor="phone" className="label">Nomor HP <span className="font-normal text-ijuk-muted">(opsional)</span></label>
        <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="081234567890" className="field" />
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} className="field" aria-describedby="pw-hint" />
        <p id="pw-hint" className="mt-1 text-xs text-ijuk-muted">Minimal 8 karakter.</p>
      </div>
      <button type="submit" className="btn btn-primary w-full py-3" disabled={busy}>{busy ? "Membuat akun…" : "Daftar"}</button>
      <p className="text-center text-sm text-ijuk-soft">
        Sudah punya akun? <Link href="/masuk" className="font-semibold text-gorga-700 hover:underline">Masuk</Link>
      </p>
    </form>
  );
}
