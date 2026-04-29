import * as XLSX from "xlsx";
import type { ProspectCandidate } from "./types";

export interface ParseResult {
  ok: boolean;
  candidates: ProspectCandidate[];
  warnings: string[];
  errors: string[];
}

const REQUIRED_HEADERS = ["name", "url"];
const KNOWN_HEADERS = [
  "name",
  "url",
  "team_url",
  "contact_url",
  "contact_email",
  "industry",
  "hq_location",
  "why_match",
];

function normalizeHeader(h: unknown): string {
  return String(h ?? "").trim().toLowerCase().replace(/\s+/g, "_");
}

function cleanCell(v: unknown): string {
  if (v === null || v === undefined) return "";
  return String(v).trim();
}

function isHttpUrl(s: string): boolean {
  return /^https?:\/\//i.test(s);
}

export async function parseXlsxFile(file: File): Promise<ParseResult> {
  const warnings: string[] = [];
  const errors: string[] = [];

  let workbook: XLSX.WorkBook;
  try {
    const buf = await file.arrayBuffer();
    workbook = XLSX.read(buf, { type: "array" });
  } catch (err) {
    return {
      ok: false,
      candidates: [],
      warnings: [],
      errors: [`Could not read file: ${err instanceof Error ? err.message : "unknown error"}`],
    };
  }

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return { ok: false, candidates: [], warnings: [], errors: ["Workbook has no sheets"] };
  }
  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "", raw: false });

  if (rows.length === 0) {
    return { ok: false, candidates: [], warnings: [], errors: ["Sheet is empty"] };
  }

  const firstRow = rows[0];
  const sheetHeaders = Object.keys(firstRow).map(normalizeHeader);
  const missing = REQUIRED_HEADERS.filter((h) => !sheetHeaders.includes(h));
  if (missing.length > 0) {
    return {
      ok: false,
      candidates: [],
      warnings: [],
      errors: [
        `Missing required columns: ${missing.join(", ")}. Sheet must have at minimum: name, url. Detected columns: ${sheetHeaders.join(", ") || "(none)"}.`,
      ],
    };
  }
  const unknown = sheetHeaders.filter((h) => !KNOWN_HEADERS.includes(h));
  if (unknown.length > 0) {
    warnings.push(`Ignoring unknown columns: ${unknown.join(", ")}`);
  }

  const seenInFile = new Set<string>();
  const candidates: ProspectCandidate[] = [];

  rows.forEach((row, idx) => {
    const get = (key: string): string => {
      const matchKey = Object.keys(row).find((k) => normalizeHeader(k) === key);
      return matchKey ? cleanCell(row[matchKey]) : "";
    };

    const name = get("name");
    const url = get("url");
    if (!name) {
      warnings.push(`Row ${idx + 2}: missing name, skipped`);
      return;
    }
    if (!url) {
      warnings.push(`Row ${idx + 2} (${name}): missing url, skipped`);
      return;
    }
    if (!isHttpUrl(url)) {
      warnings.push(`Row ${idx + 2} (${name}): url does not start with http(s), skipped`);
      return;
    }

    let domain = "";
    try {
      domain = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    } catch {
      warnings.push(`Row ${idx + 2} (${name}): invalid url, skipped`);
      return;
    }
    if (seenInFile.has(domain)) {
      warnings.push(`Row ${idx + 2} (${name}): duplicate of earlier row, skipped`);
      return;
    }
    seenInFile.add(domain);

    const teamUrlRaw = get("team_url");
    const contactUrlRaw = get("contact_url");
    const emailRaw = get("contact_email");

    candidates.push({
      name,
      url,
      team_url: teamUrlRaw && isHttpUrl(teamUrlRaw) ? teamUrlRaw : null,
      contact_url: contactUrlRaw && isHttpUrl(contactUrlRaw) ? contactUrlRaw : null,
      contact_email: emailRaw && /\S+@\S+\.\S+/.test(emailRaw) ? emailRaw : null,
      industry: get("industry") || "professional services",
      hq_location: get("hq_location"),
      why_match: get("why_match"),
    });
  });

  if (candidates.length === 0) {
    return { ok: false, candidates: [], warnings, errors: ["No valid rows found in the file"] };
  }

  return { ok: true, candidates, warnings, errors };
}
