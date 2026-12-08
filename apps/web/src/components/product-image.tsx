"use client";

import { useState } from "react";
import { CategoryArt } from "./category-art";

/** Product photo with a graceful fallback to the category illustration when missing or broken. */
export function ProductImage({ src, alt, category, className = "" }: { src: string | null; alt: string; category: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <CategoryArt category={category} seed={alt} className={`size-full ${className}`} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- photos come from sellers and Wikimedia Commons
    <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)} className={`size-full object-cover ${className}`} />
  );
}
