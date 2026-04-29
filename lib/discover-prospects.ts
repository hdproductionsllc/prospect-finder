import type Anthropic from "@anthropic-ai/sdk";
import { getAnthropic, extractJson } from "./anthropic-client";
import { buildExclusionClause } from "./existing-clients";
import { getSeenDomains, getSeenSummary, addSeenProspects, isSeenDomain } from "./seen-prospects";
import type { ProspectCandidate } from "./types";

const SYSTEM_PROMPT = `You are a sales research agent for an enterprise corporate headshot photography service.

The service profile:
- Premium, mid-market to enterprise clients
- Best-fit categories: financial services, wealth management, law firms, accounting firms, consulting firms, healthcare systems, executive search
- Worst-fit: e-commerce, pure SaaS without offices, single-location retail, sole proprietorships
- Targets firms with visible team pages, multiple offices preferred, 50+ headcount

Your job: given a city, find real prospect companies headquartered or with significant offices in that city that match the ICP.

Use the web_search tool to find them. Search for things like:
- "law firms in {city}"
- "wealth management firms {city}"
- "consulting firms {city} headquartered"
- "regional banks {city}"
- "accounting firms {city}"
- "healthcare systems {city}"

You may need 4 to 8 searches across different industry verticals to assemble a good list.

For each candidate you find, you must:
- Verify it's a real company (not a directory listing or article subject)
- Find its primary website URL (the company's own domain, not LinkedIn, not Crunchbase)
- Find the URL of its team / leadership / "our people" / attorneys / advisors page (this is where headshots live)
- Find the URL of its contact page (where someone could send an email or fill a form)
- If a public contact email is visible on the site (info@, contact@, hello@, marketing@, etc.), capture it
- Identify its industry

Return ONLY a JSON array, no prose, no markdown fences. Schema:
[
  {
    "name": "Company Name",
    "url": "https://example.com",
    "team_url": "https://example.com/our-team" | null,
    "contact_url": "https://example.com/contact" | null,
    "contact_email": "info@example.com" | null,
    "industry": "law firm" | "wealth management" | "consulting" | "accounting" | "healthcare" | "financial services" | "professional services" | etc,
    "hq_location": "City, State",
    "why_match": "One sentence on why this fits the ICP."
  }
]

If you can't find an exact URL or email, set the field to null. Don't guess at URLs or emails that may not exist.

Hard rules:
- URLs must be the company's primary website, not LinkedIn or directory pages
- Skip any company that's clearly e-commerce, SaaS-only, single-location retail, or under 25 employees
- Do not include franchises, sole proprietorships, or freelancers
- If you can't find enough good matches, return what you have rather than padding with weak fits
- Never use em dashes in any field`;

interface DiscoverInput {
  city: string;
  count: number;
  industryFilter?: string;
}

export interface DiscoverProgress {
  type: "search" | "found" | "done" | "error";
  query?: string;
  candidate?: ProspectCandidate;
  count?: number;
  message?: string;
}

export async function discoverProspects(
  input: DiscoverInput,
  onProgress: (event: DiscoverProgress) => void,
): Promise<ProspectCandidate[]> {
  const client = getAnthropic();

  const filterClause = input.industryFilter
    ? `Focus specifically on ${input.industryFilter} firms.`
    : "Aim for a mix across financial services, law, accounting, consulting, and healthcare.";

  const exclusionClause = buildExclusionClause();
  const seenDomains = await getSeenDomains();
  const seenSummary = await getSeenSummary();

  const seenClause = seenSummary.count > 0
    ? `ALSO EXCLUDE these ${seenSummary.count} companies — they have already been discovered in prior runs and must NOT appear again: ${seenSummary.companyNames.join(", ")}.`
    : "";

  const userMessage = `Find ${input.count} NEW prospect companies in ${input.city} that match the ICP. ${filterClause}

${exclusionClause}

${seenClause}

Use web search across multiple verticals. Once you have ${input.count} good candidates with verified URLs that have NOT appeared in prior runs, return the JSON array.`;

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8000,
    system: SYSTEM_PROMPT,
    tools: [
      {
        type: "web_search_20250305",
        name: "web_search",
        max_uses: 8,
      } as never,
    ],
    messages: [{ role: "user", content: userMessage }],
  });

  for (const block of response.content as Array<{ type: string; name?: string; input?: unknown }>) {
    if (block.type === "server_tool_use" && block.name === "web_search") {
      const inputObj = block.input as { query?: string } | undefined;
      if (inputObj?.query) onProgress({ type: "search", query: inputObj.query });
    }
  }

  const textBlocks = response.content.filter((b): b is Anthropic.Messages.TextBlock => b.type === "text");
  const fullText = textBlocks.map((b) => b.text).join("\n");

  const arrayMatch = fullText.match(/\[[\s\S]*\]/);
  let candidates: ProspectCandidate[] = [];
  if (arrayMatch) {
    try {
      candidates = JSON.parse(arrayMatch[0]);
    } catch {
      const obj = extractJson<{ prospects?: ProspectCandidate[] }>(fullText);
      if (obj?.prospects) candidates = obj.prospects;
    }
  }

  candidates = candidates.filter((c) => c && c.name && c.url && c.url.startsWith("http"));

  // Hard-filter any model-returned dupes against the seen list, in case the model ignored the exclusion
  candidates = candidates.filter((c) => !isSeenDomain(seenDomains, c.url));

  for (const c of candidates) {
    onProgress({ type: "found", candidate: c });
  }

  await addSeenProspects(candidates.map((c) => ({ name: c.name, url: c.url })));

  onProgress({ type: "done", count: candidates.length });

  return candidates;
}
