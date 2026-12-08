"use client";

import { useEffect, useState } from "react";
import { countdown } from "@/lib/format";

/** Live hh:mm:ss until `to`. Renders the server time first to avoid hydration jumps. */
export function Countdown({ to, className = "" }: { to: string; className?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const left = new Date(to).getTime() - (now ?? new Date(to).getTime() - 1);
  return (
    <span className={`font-display tabular-nums ${className}`} suppressHydrationWarning>
      {now === null ? "--:--:--" : countdown(left)}
    </span>
  );
}
