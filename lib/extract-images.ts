import type { ExtractedImage } from "./types";

const HEADSHOT_HINTS = [
  "team",
  "staff",
  "headshot",
  "leadership",
  "bio",
  "person",
  "profile",
  "_hs",
  "_ph",
  "portrait",
  "people",
  "partner",
  "attorney",
  "advisor",
  "professional",
  "physician",
  "doctor",
  "provider",
  "founder",
  "director",
];

const NEGATIVE_HINTS = [
  "logo",
  "icon",
  "banner",
  "hero",
  "background",
  "bg-",
  "/bg/",
  "stock",
  "office",
  "building",
  "exterior",
  "favicon",
  "sprite",
];

function scoreImage(url: string, alt: string, context: string): number {
  const u = url.toLowerCase();
  const a = alt.toLowerCase();
  const c = context.toLowerCase();
  let score = 0;

  for (const hint of HEADSHOT_HINTS) {
    if (u.includes(hint)) score += 10;
    if (a.includes(hint)) score += 5;
    if (c.includes(hint)) score += 3;
  }
  for (const neg of NEGATIVE_HINTS) {
    if (u.includes(neg)) score -= 15;
    if (a.includes(neg)) score -= 10;
  }
  if (/\b[A-Z][a-z]+\s+[A-Z][a-z]+\b/.test(alt)) score += 8;
  if (/\b[A-Z][a-z]+\s+[A-Z][a-z]+\b/.test(context)) score += 4;
  if (u.match(/\.(svg|gif)(\?|$)/)) score -= 20;

  return score;
}

function resolveUrl(baseUrl: string, href: string): string | null {
  try {
    if (href.startsWith("data:")) return null;
    return new URL(href, baseUrl).href;
  } catch {
    return null;
  }
}

export function extractImages(markdown: string, baseUrl: string, max = 8): ExtractedImage[] {
  const imageRegex = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  const candidates: { url: string; alt: string; context: string; score: number }[] = [];
  const seen = new Set<string>();

  let match;
  while ((match = imageRegex.exec(markdown)) !== null) {
    const alt = match[0].match(/!\[([^\]]*)\]/)?.[1] || "";
    const src = match[2];
    const resolved = resolveUrl(baseUrl, src);
    if (!resolved || seen.has(resolved)) continue;
    seen.add(resolved);

    const start = Math.max(0, match.index - 200);
    const end = Math.min(markdown.length, match.index + match[0].length + 200);
    const context = markdown.slice(start, end).replace(/\s+/g, " ");

    const score = scoreImage(resolved, alt, context);
    if (score > 0) candidates.push({ url: resolved, alt, context, score });
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, max).map((c) => ({ url: c.url, alt: c.alt, context: c.context }));
}

export function extractCompanyName(markdown: string, baseUrl: string): string {
  const titleMatch = markdown.match(/^#\s+(.+?)$/m);
  if (titleMatch) {
    return titleMatch[1].trim().slice(0, 80);
  }
  try {
    const host = new URL(baseUrl).hostname.replace(/^www\./, "");
    return host.split(".")[0].replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  } catch {
    return "Unknown";
  }
}

export function extractDescription(markdown: string): string {
  const lines = markdown.split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length > 80 && trimmed.length < 400 && !trimmed.startsWith("#") && !trimmed.startsWith("[") && !trimmed.startsWith("!")) {
      return trimmed;
    }
  }
  return "";
}
