/**
 * Finds a freely licensed photo on Wikimedia Commons for a search phrase (used by the seed).
 * Needs internet; returns null when offline or when nothing suitable is found, and the
 * storefront then shows an illustration for the product's category.
 */
export type FoundPhoto = { url: string; credit: string; creditUrl: string; file: string };

const USER_AGENT = "OnanMarketplace/1.0 (portfolio project; seed photo finder)";

type Page = {
  title: string;
  index?: number;
  imageinfo?: {
    thumburl?: string;
    descriptionurl?: string;
    width: number;
    height: number;
    mime: string;
    extmetadata?: Record<string, { value?: string }>;
  }[];
};

const stripHtml = (html = "") => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const REJECT = /\b(map|peta|logo|flag|bendera|diagram|chart|icon|svg|stamp|prangko|coat of arms)\b/i;

export function pickPhoto(pages: Page[], used: Set<string>): FoundPhoto | null {
  for (const page of [...pages].sort((a, b) => (a.index ?? 0) - (b.index ?? 0))) {
    const info = page.imageinfo?.[0];
    const file = page.title.replace(/^File:/, "");
    if (!info?.thumburl || used.has(file) || REJECT.test(file)) continue;
    if (!/image\/(jpeg|png|webp)/.test(info.mime) || info.width < 500 || info.height < 350) continue;
    const ratio = info.width / info.height;
    if (ratio > 2.2 || ratio < 0.45) continue;
    const artist = stripHtml(info.extmetadata?.Artist?.value) || "Kontributor Wikimedia";
    const license = stripHtml(info.extmetadata?.LicenseShortName?.value) || "lisensi bebas";
    used.add(file);
    return { url: info.thumburl, credit: `Foto: ${artist.slice(0, 120)} (${license}), Wikimedia Commons`, creditUrl: info.descriptionurl ?? "", file };
  }
  return null;
}

export async function findPhoto(search: string, used: Set<string>): Promise<FoundPhoto | null> {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    generator: "search",
    gsrnamespace: "6",
    gsrsearch: `${search} filetype:bitmap`,
    gsrlimit: "12",
    prop: "imageinfo",
    iiprop: "url|size|mime|extmetadata",
    iiurlwidth: "800",
    iiextmetadatafilter: "Artist|LicenseShortName",
  });
  try {
    const response = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, {
      headers: { "User-Agent": USER_AGENT, "Api-User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { query?: { pages?: Page[] } };
    return pickPhoto(body.query?.pages ?? [], used);
  } catch {
    return null;
  }
}
