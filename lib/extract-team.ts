const TEAM_KEYWORDS = [
  "our-team",
  "leadership",
  "about-us",
  "our-people",
  "meet-the-team",
  "team",
  "people",
  "about",
  "who-we-are",
  "leaders",
  "partners",
  "attorneys",
  "advisors",
  "professionals",
  "physicians",
  "doctors",
  "providers",
];

const TEXT_KEYWORDS = [
  "our team",
  "leadership",
  "meet the team",
  "our people",
  "about us",
  "who we are",
  "our leaders",
  "partners",
  "attorneys",
  "advisors",
  "professionals",
  "physicians",
  "providers",
  "team",
  "people",
];

interface LinkCandidate {
  url: string;
  text: string;
  score: number;
}

function scoreLink(href: string, text: string): number {
  const lowerHref = href.toLowerCase();
  const lowerText = text.toLowerCase().trim();
  let score = 0;

  for (const kw of TEAM_KEYWORDS) {
    if (lowerHref.includes(`/${kw}`) || lowerHref.endsWith(kw)) {
      score += kw.length;
    }
  }
  for (const kw of TEXT_KEYWORDS) {
    if (lowerText === kw) score += 20;
    else if (lowerText.includes(kw)) score += kw.length;
  }
  if (lowerHref.includes("blog") || lowerHref.includes("news")) score -= 30;
  if (lowerText.length > 60) score -= 10;
  return score;
}

function resolveUrl(baseUrl: string, href: string): string | null {
  try {
    return new URL(href, baseUrl).href;
  } catch {
    return null;
  }
}

export function extractTeamUrl(homepageMarkdown: string, baseUrl: string): string | null {
  const linkRegex = /\[([^\]]*)\]\(([^)]+)\)/g;
  const candidates: LinkCandidate[] = [];

  let match;
  while ((match = linkRegex.exec(homepageMarkdown)) !== null) {
    const text = match[1];
    const href = match[2].split(" ")[0];
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) continue;
    const resolved = resolveUrl(baseUrl, href);
    if (!resolved) continue;
    try {
      const baseHost = new URL(baseUrl).host;
      const resolvedHost = new URL(resolved).host;
      if (baseHost !== resolvedHost) continue;
    } catch {
      continue;
    }
    const score = scoreLink(resolved, text);
    if (score > 0) candidates.push({ url: resolved, text, score });
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].url;
}

export function extractCopyrightYear(markdown: string): number | null {
  const matches = markdown.matchAll(/(?:©|&copy;|copyright)\s*(\d{4})/gi);
  let latest: number | null = null;
  for (const m of matches) {
    const year = parseInt(m[1], 10);
    if (year >= 2000 && year <= new Date().getFullYear()) {
      if (latest === null || year > latest) latest = year;
    }
  }
  return latest;
}
