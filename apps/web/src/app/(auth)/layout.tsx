import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo, LogoMark } from "@/components/logo";
import { getSession } from "@/lib/api";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getSession()) redirect("/");
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <main id="konten" className="flex flex-col bg-white px-6 py-8 sm:px-12">
        <Link href="/" aria-label="Onan, ke beranda" className="w-fit"><Logo /></Link>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">{children}</div>
      </main>
      <aside className="relative hidden flex-col bg-ijuk text-white lg:flex" aria-hidden="true">
        <div className="flex flex-1 flex-col justify-end px-16 pb-16">
          <LogoMark className="size-20" light />
          <p className="font-wide mt-10 text-6xl leading-none font-extrabold">Horas!</p>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-white/65">
            Satu akun untuk berbelanja dan membuka toko. Ulos, kopi, andaliman, dan kerajinan Samosir dari penjual di Sumatera Utara.
          </p>
        </div>
        <div className="gorga-band h-5" />
      </aside>
    </div>
  );
}
