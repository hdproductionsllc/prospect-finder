import { getAnthropic, extractJson } from "./anthropic-client";
import type { BusinessScore } from "./types";

const SYSTEM_PROMPT = `You evaluate companies as candidates for an enterprise corporate headshot photography service.

Service profile:
- Premium pricing ($750+/person, $2K+ location minimum)
- Single photographer travels to client sites, no subcontracting
- Best-fit clients: mid-market to enterprise services-based B2B with visible team pages and ideally multiple offices
- Specifically: financial services, professional services (law, accounting, consulting), healthcare systems, executive search, wealth management
- Worst-fit: e-commerce, pure SaaS with no human-facing brand, single-location retail, sole proprietorships, agencies with stock-photo cultures

Score 0-100. Decision rules:
- PURSUE: 75+ — strong fit, multi-location or high-headcount, services industry, visible team
- MAYBE: 50-74 — partial fit, may need qualifying
- SKIP: <50 — wrong category or too small

Return ONLY a JSON object, no prose, no markdown fences. Schema:
{
  "fit_score": number,
  "decision": "PURSUE" | "MAYBE" | "SKIP",
  "signals": {
    "multi_location": boolean,
    "leadership_visible": boolean,
    "careers_page": boolean,
    "industry": string,
    "industry_match": boolean,
    "size_estimate": string,
    "copyright_year": number | null
  },
  "dated_signals": [string],
  "reasoning": string
}

Dated signals to look for:
- Stale copyright year (3+ years old)
- Stock-photo language ("our team is committed to", generic mission statements)
- Mismatched headshot eras (varied lighting/backgrounds suggesting multiple sessions over years)
- Outdated design patterns
Two-sentence reasoning max. Never use em dashes.`;

interface ScoreInput {
  companyName: string;
  homepageMarkdown: string;
  teamMarkdown: string;
  copyrightYear: number | null;
}

export async function scoreBusiness(input: ScoreInput): Promise<BusinessScore> {
  const client = getAnthropic();

  const userMessage = `Company: ${input.companyName}
Copyright year detected: ${input.copyrightYear ?? "unknown"}

HOMEPAGE CONTENT (truncated):
${input.homepageMarkdown.slice(0, 6000)}

TEAM/ABOUT PAGE CONTENT (truncated):
${input.teamMarkdown.slice(0, 6000)}

Score this company.`;

  const response = await client.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: userMessage }],
  });

  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("No text response from business scoring");
  }

  const parsed = extractJson<BusinessScore>(textBlock.text);
  if (!parsed) {
    throw new Error("Failed to parse business score JSON");
  }

  if (parsed.signals && parsed.signals.copyright_year == null && input.copyrightYear !== null) {
    parsed.signals.copyright_year = input.copyrightYear;
  }

  return parsed;
}
