/**
 * Onan mark: a Batak rumah bolon. Saddle roof in red (ridge sagging, ends sweeping up), the carved
 * gable in black with an ipon diamond, standing on its stilts. Red, black and white only.
 */
export function LogoMark({ className = "size-9", light = false }: { className?: string; light?: boolean }) {
  const ink = light ? "#fff" : "var(--color-ijuk)";
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path d="M0.5 3C8.5 11.5 16.5 14.5 24 14.5S39.5 11.5 47.5 3L43 16.5C36.5 20.2 30 21.4 24 21.4S11.5 20.2 5 16.5Z" fill="var(--color-gorga-600)" />
      <path d="M8.5 23C14 24.6 19 25.2 24 25.2S34 24.6 39.5 23L36 37.5H12Z" fill={ink} />
      <path d="M24 27.6L28 31.8L24 36L20 31.8Z" fill={light ? "var(--color-ijuk)" : "#fff"} />
      <rect x="11.5" y="39.5" width="25" height="3.2" fill={ink} />
      <rect x="14.5" y="42.7" width="3" height="4.3" fill={ink} />
      <rect x="30.5" y="42.7" width="3" height="4.3" fill={ink} />
    </svg>
  );
}

export function Logo({ light = false, className = "" }: { light?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark className="size-9" light={light} />
      <span className={`font-wide text-[1.55rem] leading-none font-extrabold ${light ? "text-white" : "text-ijuk"}`}>onan</span>
    </span>
  );
}
