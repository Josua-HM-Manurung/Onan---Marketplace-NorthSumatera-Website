import { SiteFooter, SiteHeader } from "@/components/site-header";
import { getSession } from "@/lib/api";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession();
  return (
    <>
      <SiteHeader user={user} />
      <main id="konten" className="mx-auto min-h-[60dvh] max-w-7xl px-4 pt-8">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
