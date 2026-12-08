import { notFound } from "next/navigation";
import { ShieldIcon } from "@/components/icons";
import { SideNav } from "@/components/side-nav";
import { SiteHeader } from "@/components/site-header";
import { requireSession } from "@/lib/api";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireSession("/admin");
  if (user.role !== "ADMIN") notFound();
  return (
    <>
      <SiteHeader user={user} compact />
      <div className="mx-auto grid max-w-7xl gap-6 px-4 pt-6 pb-16 grid-cols-[minmax(0,1fr)] lg:grid-cols-[13rem_minmax(0,1fr)]">
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <p className="mb-4 flex items-center gap-2 rounded-xl bg-ijuk p-3 text-sm font-bold text-white">
            <ShieldIcon className="size-5 text-gorga-400" /> Panel admin
          </p>
          <SideNav
            label="Menu admin"
            items={[
              { href: "/admin", label: "Ringkasan" },
              { href: "/admin/toko", label: "Toko" },
              { href: "/admin/produk", label: "Moderasi produk" },
              { href: "/admin/voucher", label: "Voucher" },
              { href: "/admin/flash-sale", label: "Flash sale" },
            ]}
          />
        </aside>
        <main id="konten" className="min-w-0">{children}</main>
      </div>
    </>
  );
}
