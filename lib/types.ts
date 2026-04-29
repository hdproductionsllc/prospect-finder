export type Decision = "PURSUE" | "MAYBE" | "SKIP";

export interface BusinessSignals {
  multi_location: boolean;
  leadership_visible: boolean;
  careers_page: boolean;
  industry: string;
  industry_match: boolean;
  size_estimate: string;
  copyright_year: number | null;
}

export interface BusinessScore {
  fit_score: number;
  decision: Decision;
  signals: BusinessSignals;
  dated_signals: string[];
  reasoning: string;
}

export interface VisualScores {
  background: number;
  lighting: number;
  framing: number;
  color: number;
  resolution: number;
}

export interface VisualScore {
  overall_score: number;
  scores: VisualScores;
  findings: string[];
  email_finding: string;
  image_count: number;
  verdict: "CONSISTENT" | "MIXED" | "FRAGMENTED" | "INSUFFICIENT_DATA";
}

export interface CompanyInfo {
  name: string;
  description: string;
  url: string;
  team_url: string | null;
  locations: string[];
  copyright_year: number | null;
}

export interface ContactTarget {
  primary_title: string;
  backup_titles: string[];
  linkedin_search_urls: { title: string; url: string }[];
}

export type OutreachTone = "diagnostic" | "direct" | "specialist";

export interface OutreachVariant {
  tone: OutreachTone;
  subject: string;
  body: string;
}

export interface ExtractedImage {
  url: string;
  alt: string;
  context: string;
}

export interface AnalyzeResult {
  company: CompanyInfo;
  business: BusinessScore;
  visual: VisualScore;
  contact: ContactTarget;
  variants: OutreachVariant[];
}

export interface ProspectCandidate {
  name: string;
  url: string;
  team_url: string | null;
  contact_url: string | null;
  contact_email: string | null;
  industry: string;
  hq_location: string;
  why_match: string;
}
