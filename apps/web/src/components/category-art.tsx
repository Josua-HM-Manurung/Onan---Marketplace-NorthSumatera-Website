/**
 * Illustration shown when a product has no photo: the category's motif in red, black and white.
 * Deterministic per product name, so the same product always gets the same tile.
 */
const PALETTES = [
  ["var(--color-gorga-600)", "var(--color-ijuk)", "#fff"],
  ["var(--color-ijuk)", "var(--color-gorga-500)", "#fff"],
  ["var(--color-abu-100)", "var(--color-ijuk)", "var(--color-gorga-600)"],
  ["var(--color-ijuk)", "#fff", "var(--color-gorga-500)"],
];

function hash(text: string) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

const MOTIFS: Record<string, (fg: string, accent: string) => React.ReactNode> = {
  "ulos-tenun": (fg, accent) => (
    <>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x="0" y={14 + i * 12} width="100" height={i % 2 ? 3 : 6} fill={i % 3 === 0 ? accent : fg} opacity="0.9" />
      ))}
      {[18, 40, 62, 84].map((x) => (
        <path key={x} d={`M${x} 44l6 6-6 6-6-6z`} fill={accent} />
      ))}
    </>
  ),
  kopi: (fg, accent) => (
    <g transform="translate(50 50) rotate(-30)">
      <ellipse rx="20" ry="28" fill={fg} />
      <path d="M0 -26C-8 -10 8 10 0 26" stroke={accent} strokeWidth="4" fill="none" />
    </g>
  ),
  "bumbu-rempah": (fg, accent) => (
    <>
      {[
        [38, 42],
        [58, 38],
        [48, 58],
        [64, 58],
        [34, 62],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="7" fill={i % 2 ? fg : accent} />
      ))}
      <path d="M50 20c8 6 10 14 4 20" stroke={fg} strokeWidth="3" fill="none" />
    </>
  ),
  "makanan-khas": (fg, accent) => (
    <>
      <rect x="22" y="38" width="56" height="30" rx="4" fill={fg} />
      {[30, 42, 54, 66].map((x) => (
        <circle key={x} cx={x} cy="50" r="3" fill={accent} />
      ))}
      {[36, 48, 60].map((x) => (
        <circle key={x} cx={x} cy="58" r="2.5" fill={accent} />
      ))}
    </>
  ),
  kerajinan: (fg, accent) => (
    <>
      <path d="M14 46C30 46 38 22 50 22S70 46 86 46L78 50H22z" fill={fg} />
      <rect x="28" y="52" width="44" height="22" fill={accent} />
      <path d="M50 55l6 8-6 8-6-8z" fill={fg} />
    </>
  ),
  fashion: (fg, accent) => (
    <>
      <path d="M30 40h40l4 36H26z" fill={fg} />
      <path d="M40 40c0-12 20-12 20 0" stroke={fg} strokeWidth="4" fill="none" />
      <rect x="26" y="54" width="48" height="6" fill={accent} />
    </>
  ),
};

export function CategoryArt({ category, seed, className = "" }: { category: string; seed: string; className?: string }) {
  const [bg, fg, accent] = PALETTES[hash(seed) % PALETTES.length];
  const motif = MOTIFS[category] ?? MOTIFS.kerajinan;
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className={className} role="img" aria-label="Ilustrasi produk (belum ada foto)">
      <rect width="100" height="100" fill={bg} />
      <g opacity="0.95">{motif(fg, accent)}</g>
    </svg>
  );
}
