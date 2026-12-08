import Link from "next/link";
import type { SessionUser } from "@/lib/types";
import { CartIcon, ReceiptIcon, SearchIcon, ShieldIcon, StoreIcon, UserIcon } from "./icons";
import { Logo } from "./logo";
import { LogoutButton } from "./logout-button";

const CATEGORY_LINKS = [
  ["ulos-tenun", "Ulos & tenun"],
  ["kopi", "Kopi"],
  ["bumbu-rempah", "Bumbu & rempah"],
  ["makanan-khas", "Makanan khas"],
  ["kerajinan", "Kerajinan"],
  ["fashion", "Fashion"],
] as const;

export function SiteHeader({ user, query = "", compact = false }: { user: SessionUser | null; query?: string; compact?: boolean }) {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      {!compact ? (
        <p className="bg-ijuk px-4 py-2 text-center text-[13px] text-white/85">
          <span className="hidden sm:inline">Belanja pertama? </span>Pakai kode <span className="font-semibold text-white">HORAS10</span> untuk potongan 10%.
        </p>
      ) : null}
      <div className="mx-auto flex h-[4.25rem] max-w-7xl items-center gap-4 px-4 sm:gap-8">
        <Link href="/" aria-label="Onan, ke beranda" className="shrink-0">
          <Logo />
        </Link>
        <form action="/cari" role="search" className="relative flex min-w-0 flex-1 sm:max-w-xl">
          <label htmlFor="cari" className="sr-only">Cari produk</label>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-ijuk-muted" />
          <input
            id="cari"
            name="q"
            defaultValue={query}
            placeholder="Cari ulos, kopi Lintong, andaliman"
            className="h-11 min-w-0 flex-1 rounded-full bg-abu-50 pr-4 pl-11 text-[15px] placeholder:text-ijuk-muted focus:bg-white focus:shadow-[inset_0_0_0_1.5px_var(--color-ijuk)] focus:outline-none"
          />
        </form>
        <nav aria-label="Akun" className="ml-auto flex shrink-0 items-center gap-1">
          <Link href="/keranjang" className="relative rounded-full p-2.5 hover:bg-abu-50" aria-label={`Keranjang, ${user?.cartCount ?? 0} barang`}>
            <CartIcon className="size-6" />
            {user?.cartCount ? (
              <span className="absolute top-1 right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gorga-600 px-1 text-[11px] font-bold text-white">
                {user.cartCount > 99 ? "99+" : user.cartCount}
              </span>
            ) : null}
          </Link>
          {user ? (
            <details className="group relative">
              <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full py-1.5 pr-3 pl-1.5 hover:bg-abu-50">
                <span className="flex size-8 items-center justify-center rounded-full bg-ijuk text-sm font-bold text-white">{user.name[0]?.toUpperCase()}</span>
                <span className="hidden max-w-28 truncate text-sm font-semibold lg:inline">{user.name.split(" ")[0]}</span>
              </summary>
              <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl bg-white py-2 shadow-[0_24px_48px_-16px_rgba(23,18,15,.28),0_0_0_1px_rgba(23,18,15,.06)]">
                <p className="truncate px-4 pt-1 pb-3 text-sm">
                  <span className="block font-semibold">{user.name}</span>
                  <span className="text-ijuk-muted">{user.email}</span>
                </p>
                <Link href="/pesanan" className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-abu-50">
                  <ReceiptIcon className="size-4 text-ijuk-soft" /> Pesanan saya
                </Link>
                <Link href="/akun" className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-abu-50">
                  <UserIcon className="size-4 text-ijuk-soft" /> Akun & alamat
                </Link>
                <Link href={user.store ? "/penjual" : "/buka-toko"} className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-abu-50">
                  <StoreIcon className="size-4 text-ijuk-soft" /> {user.store ? "Toko saya" : "Buka toko gratis"}
                </Link>
                {user.role === "ADMIN" ? (
                  <Link href="/admin" className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-abu-50">
                    <ShieldIcon className="size-4 text-ijuk-soft" /> Panel admin
                  </Link>
                ) : null}
                <div className="mx-4 my-1 h-px bg-abu-100" />
                <LogoutButton className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-gorga-700 hover:bg-gorga-50" />
              </div>
            </details>
          ) : (
            <>
              <Link href="/masuk" className="hidden px-3 py-2 text-sm font-semibold hover:text-gorga-700 sm:inline-flex">Masuk</Link>
              <Link href="/daftar" className="btn btn-dark px-4 py-2 text-sm">Daftar</Link>
            </>
          )}
        </nav>
      </div>
      {!compact ? (
        <nav aria-label="Kategori" className="border-b border-abu-100">
          <ul className="mx-auto flex max-w-7xl gap-6 overflow-x-auto px-4 text-sm whitespace-nowrap text-ijuk-soft [scrollbar-width:none]">
            {CATEGORY_LINKS.map(([slug, label]) => (
              <li key={slug}>
                <Link href={`/cari?kategori=${slug}`} className="block border-b-2 border-transparent pt-1 pb-3 hover:border-gorga-600 hover:text-ijuk">{label}</Link>
              </li>
            ))}
            <li className="ml-auto hidden sm:block">
              <Link href="/buka-toko" className="block pt-1 pb-3 font-semibold text-ijuk hover:text-gorga-700">Jual di Onan</Link>
            </li>
          </ul>
        </nav>
      ) : (
        <div className="h-px bg-abu-100" />
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-ijuk text-white/70">
      <div className="gorga-band h-4" aria-hidden="true" />
      <div className="mx-auto grid max-w-7xl gap-12 px-4 pt-16 pb-10 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-5 max-w-sm leading-relaxed">
            Onan berarti pasar dalam bahasa Batak. Penenun, petani kopi, dan pengrajin dari Sumatera Utara menjual langsung kepadamu, tanpa perantara.
          </p>
        </div>
        <nav aria-label="Belanja" className="text-sm">
          <p className="mb-4 font-semibold text-white">Belanja</p>
          <ul className="space-y-2.5">
            <li><Link href="/cari?kategori=ulos-tenun" className="hover:text-white">Ulos & tenun</Link></li>
            <li><Link href="/cari?kategori=kopi" className="hover:text-white">Kopi</Link></li>
            <li><Link href="/cari?kategori=bumbu-rempah" className="hover:text-white">Bumbu & rempah</Link></li>
            <li><Link href="/cari?kategori=makanan-khas" className="hover:text-white">Makanan khas</Link></li>
          </ul>
        </nav>
        <nav aria-label="Akun" className="text-sm">
          <p className="mb-4 font-semibold text-white">Akun</p>
          <ul className="space-y-2.5">
            <li><Link href="/pesanan" className="hover:text-white">Lacak pesanan</Link></li>
            <li><Link href="/keranjang" className="hover:text-white">Keranjang</Link></li>
            <li><Link href="/akun" className="hover:text-white">Alamat pengiriman</Link></li>
          </ul>
        </nav>
        <nav aria-label="Penjual" className="text-sm">
          <p className="mb-4 font-semibold text-white">Untuk penjual</p>
          <ul className="space-y-2.5">
            <li><Link href="/buka-toko" className="hover:text-white">Buka toko gratis</Link></li>
            <li><Link href="/penjual" className="hover:text-white">Dashboard penjual</Link></li>
          </ul>
        </nav>
      </div>
      <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-3 border-t border-white/10 px-4 py-6 text-xs text-white/45">
        <p>Proyek portofolio independen. Semua toko dan transaksi adalah data demo.</p>
        <p>Pembayaran diproses oleh Midtrans (sandbox).</p>
      </div>
    </footer>
  );
}
