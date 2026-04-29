import { BANKS } from "./outreach-banks";
import type { OutreachTone, OutreachVariant } from "./types";
import { stripEmDashes } from "./anthropic-client";

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededPick<T>(arr: T[], seed: number, salt: number): T {
  if (arr.length === 0) throw new Error("empty bank");
  const idx = (seed ^ Math.imul(salt, 2654435761)) >>> 0;
  return arr[idx % arr.length];
}

function industryShort(industry: string): string {
  const lower = industry.toLowerCase();
  if (lower.includes("financial") || lower.includes("wealth") || lower.includes("invest") || lower.includes("bank")) return "financial services";
  if (lower.includes("law") || lower.includes("legal")) return "law";
  if (lower.includes("accounting")) return "accounting";
  if (lower.includes("consult")) return "consulting";
  if (lower.includes("health") || lower.includes("hospital") || lower.includes("medical")) return "healthcare";
  if (lower.includes("real estate")) return "real estate";
  if (lower.includes("education") || lower.includes("university")) return "education";
  return industry || "professional services";
}

function fillTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? "");
}

interface VariantInput {
  companyName: string;
  industry: string;
  emailFinding: string;
  seed?: number;
}

const SIGNATURE = "\n\nHenry\nHenry David Photography";

const TONE_INCLUDES: Record<OutreachTone, { consequence: boolean; benefits: boolean }> = {
  diagnostic: { consequence: true, benefits: true },
  direct: { consequence: false, benefits: false },
  specialist: { consequence: true, benefits: true },
};

export function buildVariant(tone: OutreachTone, input: VariantInput): OutreachVariant {
  const banks = BANKS[tone];
  const seed = input.seed ?? hashSeed(`${input.companyName}|${tone}`);

  const finding = input.emailFinding && input.emailFinding.trim().length > 0
    ? input.emailFinding.trim().replace(/\.$/, "")
    : "the headshot standards vary across departments and what looks like several time periods";

  const vars = {
    company: input.companyName,
    finding,
    industry_short: industryShort(input.industry),
  };

  const subject = fillTemplate(seededPick(banks.subjects, seed, 1), vars);
  const opening = fillTemplate(seededPick(banks.openings, seed, 2), vars);
  const bridge = fillTemplate(seededPick(banks.bridges, seed, 3), vars);
  const consequence = fillTemplate(seededPick(banks.consequences, seed, 4), vars);
  const bodyCore = fillTemplate(seededPick(banks.body_cores, seed, 5), vars);
  const benefitsList = fillTemplate(seededPick(banks.benefits_lists, seed, 6), vars);
  const cta = fillTemplate(seededPick(banks.ctas, seed, 7), vars);
  const softClose = fillTemplate(seededPick(banks.soft_closes, seed, 8), vars);

  const include = TONE_INCLUDES[tone];

  const sections = [
    `Hi {first_name},`,
    opening,
    bridge,
  ];
  if (include.consequence) sections.push(consequence);
  sections.push(bodyCore);
  if (include.benefits) sections.push(benefitsList);
  sections.push(cta);
  sections.push(softClose);

  const body = sections.join("\n\n");

  return {
    tone,
    subject: stripEmDashes(subject),
    body: stripEmDashes(body) + SIGNATURE,
  };
}

export function generateAllVariants(input: VariantInput): OutreachVariant[] {
  return [
    buildVariant("diagnostic", input),
    buildVariant("direct", input),
    buildVariant("specialist", input),
  ];
}
