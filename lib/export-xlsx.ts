import * as XLSX from "xlsx";
import type { ProspectCandidate, OutreachVariant } from "./types";

interface CandidateExportRow extends ProspectCandidate {
  finding?: string;
  variants?: OutreachVariant[] | null;
}

function findVariant(variants: OutreachVariant[] | null | undefined, tone: string): OutreachVariant | null {
  if (!variants) return null;
  return variants.find((v) => v.tone === tone) ?? null;
}

function buildFilename(prefix: string): string {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}`;
  return `${prefix}-${stamp}.xlsx`;
}

export function exportCandidatesXlsx(candidates: CandidateExportRow[]): void {
  const rows = candidates.map((c) => {
    const diagnostic = findVariant(c.variants, "diagnostic");
    const specialist = findVariant(c.variants, "specialist");
    const direct = findVariant(c.variants, "direct");
    return {
      name: c.name,
      url: c.url,
      team_url: c.team_url ?? "",
      contact_url: c.contact_url ?? "",
      contact_email: c.contact_email ?? "",
      industry: c.industry,
      hq_location: c.hq_location,
      why_match: c.why_match,
      observation: c.finding ?? "",
      diagnostic_subject: diagnostic?.subject ?? "",
      diagnostic_body: diagnostic?.body ?? "",
      specialist_subject: specialist?.subject ?? "",
      specialist_body: specialist?.body ?? "",
      direct_subject: direct?.subject ?? "",
      direct_body: direct?.body ?? "",
    };
  });

  const ws = XLSX.utils.json_to_sheet(rows, {
    header: [
      "name", "url", "team_url", "contact_url", "contact_email",
      "industry", "hq_location", "why_match", "observation",
      "diagnostic_subject", "diagnostic_body",
      "specialist_subject", "specialist_body",
      "direct_subject", "direct_body",
    ],
  });

  ws["!cols"] = [
    { wch: 32 }, { wch: 38 }, { wch: 38 }, { wch: 38 }, { wch: 28 },
    { wch: 20 }, { wch: 20 }, { wch: 40 }, { wch: 40 },
    { wch: 36 }, { wch: 60 },
    { wch: 36 }, { wch: 60 },
    { wch: 36 }, { wch: 60 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Prospects");
  XLSX.writeFile(wb, buildFilename("prospects"));
}

interface SeenEntry {
  name: string;
  url: string;
  domain: string;
  first_seen: string;
}

export function exportSeenXlsx(entries: SeenEntry[]): void {
  const ws = XLSX.utils.json_to_sheet(entries, {
    header: ["name", "url", "domain", "first_seen"],
  });
  ws["!cols"] = [{ wch: 36 }, { wch: 38 }, { wch: 28 }, { wch: 22 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Master List");
  XLSX.writeFile(wb, buildFilename("hdp-master-list"));
}
