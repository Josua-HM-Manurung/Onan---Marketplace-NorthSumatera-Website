import Link from "next/link";
import { ORDER_TABS } from "@/lib/constants";

export function OrderTabs({ base, active, counts }: { base: string; active: string; counts: Record<string, number> }) {
  return (
    <nav aria-label="Status pesanan" className="-mx-4 mb-4 overflow-x-auto px-4">
      <ul className="flex gap-1.5">
        {ORDER_TABS.map((tab) => {
          const count = tab.statuses?.reduce((sum, s) => sum + (counts[s] ?? 0), 0);
          return (
            <li key={tab.value}>
              <Link
                href={tab.value ? `${base}?status=${tab.value}` : base}
                aria-current={active === tab.value ? "page" : undefined}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap ${active === tab.value ? "bg-ijuk text-white" : "bg-abu-50"}`}
              >
                {tab.label}
                {count ? <span className={`rounded-full px-1.5 text-xs ${active === tab.value ? "bg-white/20" : "bg-gorga-600 text-white"}`}>{count}</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
