"use client";

import { useState } from "react";
import { formatShortDate, rupiah, rupiahShort } from "@/lib/format";

/**
 * Single-series daily bar chart (revenue). Thin bars anchored to the baseline, recessive grid,
 * hover/focus tooltip, and a screen-reader table. One series, so no legend: the title names it.
 */
export function DailyBars({ data, valueKey, label }: { data: { day: string; [key: string]: number | string }[]; valueKey: string; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const width = 720;
  const height = 220;
  const pad = { top: 12, right: 8, bottom: 26, left: 44 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const values = data.map((d) => Number(d[valueKey]));
  const max = Math.max(1, ...values);
  const nice = Math.pow(10, Math.floor(Math.log10(max)));
  const top = Math.ceil(max / nice) * nice;
  const step = innerW / data.length;
  const bar = Math.max(4, step - 4);
  const y = (v: number) => pad.top + innerH - (v / top) * innerH;
  const active = hover === null ? null : data[hover];

  return (
    <figure className="relative">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label={label} onMouseLeave={() => setHover(null)}>
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={pad.left} x2={width - pad.right} y1={y(top * f)} y2={y(top * f)} stroke="var(--color-abu-200)" />
            <text x={pad.left - 6} y={y(top * f) + 4} textAnchor="end" fontSize="11" fill="var(--color-ijuk-muted)">{rupiahShort(top * f)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const v = values[i];
          const x = pad.left + i * step + (step - bar) / 2;
          const h = Math.max(v > 0 ? 2 : 0, (v / top) * innerH);
          return (
            <g key={d.day}>
              <rect x={x} y={pad.top + innerH - h} width={bar} height={h} rx={Math.min(4, bar / 2)} fill={hover === i ? "var(--color-gorga-700)" : "var(--color-gorga-500)"} />
              <rect x={pad.left + i * step} y={pad.top} width={step} height={innerH} fill="transparent" tabIndex={0} aria-label={`${formatShortDate(d.day)}: ${rupiah(v)}`} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} />
            </g>
          );
        })}
        {[0, Math.floor(data.length / 2), data.length - 1].map((i, n) => (
          <text key={i} x={n === 0 ? pad.left : n === 2 ? width - pad.right : pad.left + i * step + step / 2} y={height - 8} textAnchor={n === 0 ? "start" : n === 2 ? "end" : "middle"} fontSize="11" fill="var(--color-ijuk-muted)">
            {formatShortDate(`${data[i].day}T12:00:00+07:00`)}
          </text>
        ))}
      </svg>
      {active && hover !== null ? (
        <div
          className="pointer-events-none absolute top-0 z-10 rounded-lg bg-ijuk px-3 py-2 text-xs whitespace-nowrap text-white shadow-lg"
          style={{ left: `${((pad.left + hover * step + step / 2) / width) * 100}%`, transform: `translateX(${hover < data.length * 0.15 ? "-10%" : hover > data.length * 0.85 ? "-90%" : "-50%"})` }}
        >
          <p className="font-bold">{rupiah(Number(active[valueKey]))}</p>
          <p className="text-white/70">{formatShortDate(`${active.day}T12:00:00+07:00`)} · {String(active.orders ?? "")} pesanan</p>
        </div>
      ) : null}
      <table className="sr-only">
        <caption>{label}</caption>
        <tbody>
          {data.map((d, i) => (
            <tr key={d.day}><td>{d.day}</td><td>{values[i]}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
