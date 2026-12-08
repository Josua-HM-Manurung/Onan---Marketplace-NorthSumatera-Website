import type { Metadata, Viewport } from "next";
import { Archivo, Figtree } from "next/font/google";
import "./globals.css";

// Archivo (display): set expanded (wdth axis) for headings, like lettering carved on a gable board.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
// Figtree (text): friendly, very readable at small sizes on product listings.
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  title: { default: "Onan — Pasar online produk khas Sumatera Utara", template: "%s · Onan" },
  description: "Belanja ulos, kopi Lintong dan Sidikalang, andaliman, bika ambon, dan kerajinan Samosir langsung dari penjual di Sumatera Utara.",
  openGraph: { siteName: "Onan", locale: "id_ID", type: "website" },
};

export const viewport: Viewport = { themeColor: "#17120f" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${archivo.variable} ${figtree.variable}`}>
      <body className="min-h-dvh overflow-x-clip bg-white font-sans text-ijuk antialiased">
        <a href="#konten" className="sr-only z-50 rounded bg-ijuk px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
          Langsung ke konten
        </a>
        {children}
      </body>
    </html>
  );
}
