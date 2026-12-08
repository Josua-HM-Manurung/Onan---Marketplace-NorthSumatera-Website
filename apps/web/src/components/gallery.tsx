"use client";

import { useState } from "react";
import { ProductImage } from "./product-image";

export function Gallery({ images, name, category }: { images: { url: string; credit: string | null; creditUrl: string | null }[]; name: string; category: string }) {
  const [index, setIndex] = useState(0);
  const current = images[index] ?? null;
  return (
    <div>
      <div className="aspect-square overflow-hidden rounded-2xl bg-abu-100">
        <ProductImage src={current?.url ?? null} alt={name} category={category} />
      </div>
      {current?.credit ? (
        <p className="mt-1.5 text-[11px] text-ijuk-muted">
          {current.creditUrl ? (
            <a href={current.creditUrl} target="_blank" rel="noreferrer" className="hover:underline">{current.credit}</a>
          ) : (
            current.credit
          )}
        </p>
      ) : null}
      {images.length > 1 ? (
        <div className="mt-3 flex gap-2">
          {images.map((image, i) => (
            <button
              key={image.url}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Foto ${i + 1}`}
              aria-pressed={i === index}
              className={`size-16 overflow-hidden rounded-lg ring-2 ${i === index ? "ring-gorga-600" : "ring-transparent"}`}
            >
              <ProductImage src={image.url} alt="" category={category} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
