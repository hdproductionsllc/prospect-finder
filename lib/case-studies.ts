export type CaseStudyType = "featured" | "logo";

export interface CaseStudy {
  client_name: string;
  industries: string[];
  description: string;
  type: CaseStudyType;
  url?: string;
  highlights?: string[];
  pull_quote?: string;
}

export const HDP_GLOBAL_AUTHORITY = {
  organizations_served: "120+",
  states_covered: "47",
  years_in_business: "8",
  median_proof_turnaround: "24 hours (industry standard is 7 to 14 days)",
  marquee_clients: "Merrill Lynch, KPMG, WashU Medicine, Boeing, FedEx, Bank of America, Accenture",
  state_of_industry_report:
    "Henry authored the 2026 State of Corporate Headshots report, drawing on eight years of shoots, invoices, and intake conversations across 120 organizations in 47 states.",
};

export const CASE_STUDIES: CaseStudy[] = [
  {
    type: "featured",
    client_name: "MHS Legacy",
    industries: [
      "multi-location", "enterprise", "manufacturing", "industrial", "construction",
      "diversified", "agriculture", "logistics",
    ],
    description:
      "Multi-location nationwide headshot program replacing stiff, mismatched corporate photos. One unified visual standard now carried across every office and every new hire.",
    highlights: [
      "50+ team members photographed across multiple offices",
      "Nationwide coverage with one consistent visual standard",
      "Replaced a fragmented set of corporate photos accumulated over years",
      "Onboarding system in place so new hires automatically match the standard",
    ],
    url: "https://www.henrydavidphotography.com/case-studies/mhs-legacy-nationwide-headshots",
  },
  {
    type: "featured",
    client_name: "Merrill Lynch: The Taxman & Landy Team (Clayton, MO)",
    industries: ["wealth management", "financial services", "investment", "advisory", "banking"],
    description:
      "Rebranded a growing wealth management team with a cohesive group portrait composited from individual sessions, plus matching individual headshots. Now the team's core imagery across every client-facing surface.",
    highlights: [
      "8-member wealth management team",
      "Located at the Centene Building in Clayton, St. Louis",
      "Group portrait composited from individual sessions for perfect lighting on every face",
      "Imagery now used across every client-facing channel",
    ],
    url: "https://www.henrydavidphotography.com/case-studies/merrill-lynch-taxman-landy-team",
  },
  {
    type: "featured",
    client_name: "Merrill Lynch: Kansas City Team",
    industries: ["wealth management", "financial services", "investment", "advisory", "banking"],
    description:
      "Full kickoff on location in Kansas City. Group portrait plus matching individual headshots, all delivered within one week of the shoot.",
    highlights: [
      "7-member wealth management team",
      "On-location in Kansas City",
      "Group portrait plus individual headshots, delivered in one week",
    ],
    url: "https://www.henrydavidphotography.com/case-studies/merrill-lynch-kansas-city-team",
  },
  {
    type: "featured",
    client_name: "Precision Skin Care Dermatology",
    industries: ["healthcare", "dermatology", "medical practice", "physician", "clinical"],
    description:
      "Beauty-inspired branding photography for a dermatology practice relaunch. Full 50+ asset library ready before launch day.",
    highlights: [
      "50+ visual assets delivered before launch",
      "Full rebrand-supporting library, not just headshots",
      "Beauty-inspired aesthetic tailored to dermatology",
    ],
    url: "https://www.henrydavidphotography.com/case-studies/precision-skin-care-dermatology",
  },
  {
    type: "featured",
    client_name: "Walker Deibel (WSJ and USA Today bestselling author of Buy Then Build)",
    industries: ["personal branding", "author", "publishing", "speaker", "executive"],
    description:
      "Built a personal brand library from one session that has carried four years of book marketing, podcast appearances, YouTube thumbnails, and LinkedIn content.",
    highlights: [
      "250+ final assets in the library",
      "Four years of active use across multiple channels",
      "One session covered book launch, speaking, and ongoing content",
    ],
    url: "https://www.henrydavidphotography.com/case-studies/walker-deibel-personal-branding",
  },
  {
    type: "featured",
    client_name: "US India Business Council",
    industries: ["event", "conference", "association", "trade group", "nonprofit"],
    description:
      "Multi-day conference coverage with headshot booth, video, and same-day social content turnaround during the event.",
    highlights: [
      "300+ attendees across multiple days",
      "100+ headshots captured during the event",
      "Same-day social content turnaround",
    ],
    url: "https://www.henrydavidphotography.com/case-studies/us-india-business-council",
  },
  {
    type: "featured",
    client_name: "Taylor Family Department of Neurosurgery, Washington University School of Medicine",
    industries: [
      "healthcare", "hospital", "hospital system", "academic medicine",
      "medical", "neurosurgery", "physician", "clinical", "medicine",
    ],
    description:
      "Henry rebuilt the visual presentation for the Taylor Family Department of Neurosurgery at Washington University School of Medicine after a previous round of headshots left the department feeling misrepresented. Now in year four of an ongoing partnership.",
    highlights: [
      "200+ faculty, fellows, residents, and staff photographed",
      "Four-plus year ongoing partnership, rolling sessions for new hires",
      "Multiple clinical and research sites with identical quality across all of them",
      "24-hour proofing turnaround, same-day delivery for urgent grant or media needs",
      "Worked around OR schedules and patient care, set up studio in a conference room in 30 minutes",
      "Scope expanded from headshots into research videography for the Zipfel cerebrovascular neuroscience lab",
    ],
    pull_quote:
      "We thought this would be the painful part. It ended up being the easiest part. Faculty came out of it asking when Henry would be back.",
    url: "https://www.henrydavidphotography.com/case-studies/washington-university-neurosurgery",
  },
  {
    type: "featured",
    client_name: "Merrill Lynch (Missouri teams, including the Taxman & Landy Team)",
    industries: ["wealth management", "financial services", "investment", "advisory", "banking"],
    description:
      "Henry has photographed multiple Merrill Lynch wealth management teams across Missouri, including a featured composite group portrait of the Taxman & Landy Team where eight wealth management professionals were composited into one cohesive group portrait.",
  },
  // Logo-bar entries — lighter "we've worked with them" social proof
  { type: "logo", client_name: "Boeing", industries: ["aerospace", "defense", "manufacturing", "fortune 500", "industrial"], description: "Boeing is one of HDP's enterprise clients." },
  { type: "logo", client_name: "KPMG", industries: ["accounting", "professional services", "audit", "tax", "advisory", "consulting", "big four"], description: "KPMG is one of HDP's enterprise clients." },
  { type: "logo", client_name: "WashU Medicine (Washington University School of Medicine)", industries: ["healthcare", "hospital", "academic medicine", "medical", "physician", "clinical"], description: "WashU Medicine is one of HDP's enterprise clients (long-running engagement, see featured Neurosurgery case study)." },
  { type: "logo", client_name: "FedEx", industries: ["logistics", "shipping", "transportation", "fortune 500", "supply chain"], description: "FedEx is one of HDP's enterprise clients." },
  { type: "logo", client_name: "Edward Jones", industries: ["wealth management", "financial services", "investment", "advisory"], description: "Edward Jones is one of HDP's enterprise clients." },
  { type: "logo", client_name: "Accenture", industries: ["consulting", "professional services", "technology consulting", "management consulting"], description: "Accenture is one of HDP's enterprise clients." },
  { type: "logo", client_name: "Northwestern Mutual", industries: ["insurance", "wealth management", "financial services", "investment"], description: "Northwestern Mutual is one of HDP's enterprise clients." },
  { type: "logo", client_name: "Grant Thornton", industries: ["accounting", "professional services", "audit", "tax", "advisory"], description: "Grant Thornton is one of HDP's enterprise clients." },
  { type: "logo", client_name: "Novo Nordisk", industries: ["pharmaceuticals", "healthcare", "biotech", "life sciences"], description: "Novo Nordisk is one of HDP's enterprise clients." },
  { type: "logo", client_name: "Bank of America", industries: ["banking", "financial services", "wealth management"], description: "Bank of America is one of HDP's enterprise clients." },
  { type: "logo", client_name: "IWR North America", industries: ["manufacturing", "industrial", "construction", "skylights"], description: "IWR North America is one of HDP's enterprise clients." },
  { type: "logo", client_name: "RubinBrown", industries: ["accounting", "professional services", "audit", "tax", "advisory"], description: "RubinBrown is one of HDP's accounting/professional services clients." },
  { type: "logo", client_name: "EY (Ernst & Young)", industries: ["accounting", "professional services", "audit", "tax", "advisory", "consulting", "big four"], description: "EY managing director Wendy Menghini sat for HDP and provided a testimonial." },
  { type: "logo", client_name: "Ascend Venture Capital", industries: ["venture capital", "private equity", "investment", "financial services"], description: "Yinka Faleti, Venture Partner at Ascend Venture Capital, sat for HDP and provided a testimonial." },
  { type: "logo", client_name: "Compass", industries: ["real estate", "brokerage", "residential real estate", "commercial real estate"], description: "Compass is one of HDP's enterprise clients." },
];

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
}

interface PickResult {
  featured: CaseStudy[];
  logos: CaseStudy[];
}

export function pickCaseStudies(industry: string, maxFeatured = 1, maxLogos = 4): PickResult {
  const result: PickResult = { featured: [], logos: [] };
  if (!industry) return result;
  const ind = normalize(industry);

  const matches: { study: CaseStudy; score: number }[] = [];
  for (const study of CASE_STUDIES) {
    let score = 0;
    for (const tag of study.industries) {
      const t = normalize(tag);
      if (ind === t) score += 10;
      else if (ind.includes(t) || t.includes(ind)) score += 5;
    }
    if (score > 0) matches.push({ study, score });
  }
  matches.sort((a, b) => b.score - a.score);

  for (const m of matches) {
    if (m.study.type === "featured" && result.featured.length < maxFeatured) {
      result.featured.push(m.study);
    } else if (m.study.type === "logo" && result.logos.length < maxLogos) {
      result.logos.push(m.study);
    }
  }
  return result;
}

export function formatCaseStudiesForPrompt(picked: PickResult): string {
  const sections: string[] = [];

  sections.push(
    `HDP global authority signals (always available, lean on these even when no industry-specific case study matches):\n` +
    `- ${HDP_GLOBAL_AUTHORITY.organizations_served} organizations served across ${HDP_GLOBAL_AUTHORITY.states_covered} states\n` +
    `- ${HDP_GLOBAL_AUTHORITY.years_in_business} years in business\n` +
    `- Median proof turnaround: ${HDP_GLOBAL_AUTHORITY.median_proof_turnaround}\n` +
    `- Marquee clients across portfolio: ${HDP_GLOBAL_AUTHORITY.marquee_clients}\n` +
    `- ${HDP_GLOBAL_AUTHORITY.state_of_industry_report}`,
  );

  if (picked.featured.length > 0) {
    const featuredBlocks = picked.featured.map((s) => {
      const lines = [`- ${s.client_name}`];
      lines.push(`  what: ${s.description}`);
      if (s.highlights && s.highlights.length > 0) {
        lines.push(`  highlights:`);
        for (const h of s.highlights) lines.push(`    * ${h}`);
      }
      if (s.pull_quote) lines.push(`  pull-quote: "${s.pull_quote}"`);
      return lines.join("\n");
    });
    sections.push(`FEATURED case studies that match this industry (use specifics — number of people, length of partnership, multi-site, turnaround, or the pull-quote — never use a vague mention when specifics are available):\n${featuredBlocks.join("\n\n")}`);
  }

  if (picked.logos.length > 0) {
    const logoLines = picked.logos.map((s) => `- ${s.client_name} (${s.description})`);
    sections.push(`LOGO-BAR clients in this industry (lighter "we've helped them" social proof, name them when relevant — you can string up to two together: e.g. "I've worked with [X] and [Y] on similar standardization programs"):\n${logoLines.join("\n")}`);
  }

  if (picked.featured.length === 0 && picked.logos.length === 0) {
    sections.push(`No industry-specific case studies match. Lean on the global authority signals above (120+ organizations, 47 states, 8 years, 24-hour turnaround) and pattern/exclusivity claims. NEVER fabricate a specific client name.`);
  }

  sections.push(
    `Hard rules on credibility:\n` +
    `- Use AT MOST one featured case study per email (the deep one with specifics).\n` +
    `- May ALSO include up to two logo-bar names in the same email if they fit naturally.\n` +
    `- Never list more than three client names in a single email — it reads as bragging.\n` +
    `- For featured case studies, prefer ONE concrete number or detail over a list (e.g. "200+ faculty across multiple sites" or "four-year ongoing partnership", not all of them).\n` +
    `- Place the credibility marker early — opening or bridge — so it lands before the observation.`,
  );

  return sections.join("\n\n");
}
