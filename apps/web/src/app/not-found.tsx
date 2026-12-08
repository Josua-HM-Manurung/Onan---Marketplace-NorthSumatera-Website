import Link from "next/link";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-ijuk px-6 text-center text-white">
      <Link href="/" aria-label="Onan, ke beranda"><Logo light /></Link>
      <div className="gorga-band my-8 h-3 w-48 opacity-80" aria-hidden />
      <h1 className="font-display text-4xl font-extrabold">Lapak ini tidak ditemukan</h1>
      <p className="mt-3 max-w-md text-white/70">Halaman yang kamu cari mungkin sudah dipindah, produknya diarsipkan, atau alamatnya salah ketik.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn btn-primary">Kembali ke beranda</Link>
        <Link href="/cari" className="btn border border-white/30 text-white hover:bg-white/10">Jelajahi produk</Link>
      </div>
    </main>
  );
}
