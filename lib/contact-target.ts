import type { BusinessSignals, ContactTarget } from "./types";

const GENERIC_BACKUPS = ["Marketing Director", "Communications Manager", "HR Director"];

interface TargetInput {
  industry: string;
  signals: BusinessSignals;
  companyName: string;
}

export function pickContactTitles(input: TargetInput): { primary: string; backups: string[] } {
  const ind = (input.industry || "").toLowerCase();
  const heavyCareers = input.signals.careers_page;

  if (ind.includes("financial") || ind.includes("wealth") || ind.includes("bank") || ind.includes("invest")) {
    return {
      primary: "Director of Marketing",
      backups: ["Head of Communications", "Chief Marketing Officer"],
    };
  }
  if (ind.includes("law") || ind.includes("legal") || ind.includes("accounting") || ind.includes("consulting") || ind.includes("professional services")) {
    return {
      primary: "Chief Marketing Officer",
      backups: ["Director of Marketing", "Marketing Manager"],
    };
  }
  if (ind.includes("health") || ind.includes("hospital") || ind.includes("medical") || ind.includes("clinic")) {
    return {
      primary: "Director of Communications",
      backups: ["Marketing Director", "Chief Communications Officer"],
    };
  }
  if (heavyCareers) {
    return {
      primary: "Director of Talent Acquisition",
      backups: ["Head of People", "Employer Brand Manager"],
    };
  }
  if (input.signals.leadership_visible) {
    return {
      primary: "Marketing Director",
      backups: ["Communications Manager", "Office Manager"],
    };
  }
  return {
    primary: "Chief Operating Officer",
    backups: ["Director of HR", "Head of People"],
  };
}

export function buildLinkedInUrl(title: string, company: string): string {
  const keywords = `"${title}" "${company}"`;
  const encoded = encodeURIComponent(keywords);
  return `https://www.linkedin.com/search/results/people/?keywords=${encoded}&origin=GLOBAL_SEARCH_HEADER`;
}

export function buildContactTarget(input: TargetInput): ContactTarget {
  const { primary, backups } = pickContactTitles(input);
  const allTitles = [primary, ...backups];
  const dedupedBackups = Array.from(new Set([...backups, ...GENERIC_BACKUPS])).filter((t) => t !== primary).slice(0, 4);

  return {
    primary_title: primary,
    backup_titles: dedupedBackups,
    linkedin_search_urls: allTitles.map((title) => ({
      title,
      url: buildLinkedInUrl(title, input.companyName),
    })),
  };
}
