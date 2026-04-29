"use client";

import { useEffect, useRef, useState } from "react";
import type { ProspectCandidate, OutreachVariant } from "@/lib/types";
import { parseXlsxFile } from "@/lib/parse-xlsx";
import { exportCandidatesXlsx, exportSeenXlsx } from "@/lib/export-xlsx";

interface CandidateRow extends ProspectCandidate {
  finding: string;
  variants: OutreachVariant[] | null;
  generating: boolean;
  rerollNonce: number;
  error: string | null;
}

export default function DiscoverPage() {
  const [city, setCity] = useState("");
  const [count, setCount] = useState(5);
  const [industryFilter, setIndustryFilter] = useState("");
  const [running, setRunning] = useState(false);
  const [searches, setSearches] = useState<string[]>([]);
  const [candidates, setCandidates] = useState<CandidateRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [seenCount, setSeenCount] = useState<number>(0);
  const [importStatus, setImportStatus] = useState<{ kind: "ok" | "warn" | "error"; lines: string[] } | null>(null);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function refreshSeen() {
    try {
      const res = await fetch("/api/seen");
      const json = await res.json();
      setSeenCount(json.count || 0);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    refreshSeen();
  }, []);

  async function clearSeen() {
    if (!confirm("Clear the previously-discovered list? They will become re-discoverable.")) return;
    await fetch("/api/seen", { method: "DELETE" });
    refreshSeen();
  }

  async function exportMasterList() {
    try {
      const res = await fetch("/api/seen?detail=1");
      const json = await res.json();
      const entries = Array.isArray(json.entries) ? json.entries : [];
      if (entries.length === 0) {
        alert("Master list is empty.");
        return;
      }
      exportSeenXlsx(entries);
    } catch (err) {
      alert("Export failed: " + (err instanceof Error ? err.message : "unknown error"));
    }
  }

  function exportCurrent() {
    if (candidates.length === 0) {
      alert("No candidates to export.");
      return;
    }
    exportCandidatesXlsx(candidates);
  }

  async function handleFile(file: File) {
    setImportStatus(null);
    setImporting(true);
    try {
      const parsed = await parseXlsxFile(file);
      if (!parsed.ok) {
        setImportStatus({ kind: "error", lines: parsed.errors });
        return;
      }

      const persistRes = await fetch("/api/seen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidates: parsed.candidates.map((c) => ({ name: c.name, url: c.url })),
          filter_duplicates: true,
        }),
      });
      const persist: { added?: number; skipped?: number } = await persistRes.json();

      const newRows: CandidateRow[] = parsed.candidates.map((c) => ({
        ...c,
        finding: "",
        variants: null,
        generating: false,
        rerollNonce: 0,
        error: null,
      }));

      setCandidates((prev) => {
        const merged = [...prev];
        for (const row of newRows) {
          if (!merged.find((m) => m.url === row.url)) merged.push(row);
        }
        return merged;
      });

      const lines: string[] = [];
      lines.push(`Imported ${parsed.candidates.length} valid rows from ${file.name}.`);
      if ((persist.added ?? 0) > 0) lines.push(`${persist.added} added to dedup memory.`);
      if ((persist.skipped ?? 0) > 0) lines.push(`${persist.skipped} were already in dedup memory.`);
      for (const w of parsed.warnings) lines.push(`Warning: ${w}`);

      setImportStatus({ kind: parsed.warnings.length > 0 ? "warn" : "ok", lines });
      refreshSeen();
    } catch (err) {
      setImportStatus({ kind: "error", lines: [err instanceof Error ? err.message : "Import failed"] });
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function run(e?: React.FormEvent) {
    e?.preventDefault();
    if (!city.trim() || running) return;
    setRunning(true);
    setSearches([]);
    setCandidates([]);
    setError(null);

    try {
      const res = await fetch("/api/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          city: city.trim(),
          count,
          industry_filter: industryFilter.trim() || undefined,
        }),
      });
      if (!res.body) throw new Error("no stream");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const json = JSON.parse(line.slice(6));
          if (json.type === "search") {
            setSearches((prev) => [...prev, json.query]);
          } else if (json.type === "found") {
            const c = json.candidate as ProspectCandidate;
            setCandidates((prev) => {
              if (prev.find((p) => p.url === c.url)) return prev;
              return [...prev, { ...c, finding: "", variants: null, generating: false, rerollNonce: 0, error: null }];
            });
          } else if (json.type === "error") {
            setError(json.message);
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Discovery failed");
    } finally {
      setRunning(false);
      refreshSeen();
    }
  }

  function updateCandidate(url: string, patch: Partial<CandidateRow>) {
    setCandidates((prev) => prev.map((c) => (c.url === url ? { ...c, ...patch } : c)));
  }

  async function generate(c: CandidateRow, reroll = false) {
    const nonce = reroll ? c.rerollNonce + 1 : 0;
    updateCandidate(c.url, { generating: true, rerollNonce: nonce, error: null });
    try {
      const res = await fetch("/api/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company_name: c.name,
          industry: c.industry,
          finding: c.finding,
          reroll_nonce: nonce > 0 ? nonce : undefined,
        }),
      });
      const json = await res.json();
      if (json.variants) {
        updateCandidate(c.url, { variants: json.variants, generating: false });
      } else {
        updateCandidate(c.url, { generating: false, error: json.error || "Generation failed" });
      }
    } catch (err) {
      updateCandidate(c.url, { generating: false, error: err instanceof Error ? err.message : "Generation failed" });
    }
  }

  const discoverCost = 0.15;

  return (
    <div>
      <div className="flex items-baseline justify-between flex-wrap gap-3 mb-2">
        <h1 className="font-display text-4xl">Find prospects</h1>
        <div className="font-mono text-sm text-muted">
          dedup memory: <span className="text-ink">{seenCount}</span> {seenCount === 1 ? "company" : "companies"}
          {seenCount > 0 && (
            <>
              <button onClick={exportMasterList} className="ml-3 text-amber hover:underline">export master xlsx</button>
              <button onClick={clearSeen} className="ml-3 text-oxblood hover:underline">clear</button>
            </>
          )}
        </div>
      </div>
      <p className="text-muted mb-6">
        Type a city, get ICP-matched companies. Click each team page to eyeball, then generate outreach.
        Already-discovered companies are auto-excluded.
      </p>

      <form onSubmit={run} className="card p-5 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
          <div className="md:col-span-2">
            <label className="label block mb-1">City</label>
            <input type="text" required placeholder="St. Louis, MO" value={city}
              onChange={(e) => setCity(e.target.value)} disabled={running} />
          </div>
          <div>
            <label className="label block mb-1">Count</label>
            <input type="number" min={3} max={50} value={count}
              onChange={(e) => setCount(parseInt(e.target.value, 10) || 5)} disabled={running} />
          </div>
        </div>
        <div className="mb-3">
          <label className="label block mb-1">Industry filter (optional)</label>
          <input type="text" placeholder="e.g., law firms, wealth management, healthcare"
            value={industryFilter} onChange={(e) => setIndustryFilter(e.target.value)} disabled={running} />
        </div>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <button type="submit" disabled={running} className="btn-primary">
            {running ? "Searching..." : "Find prospects"}
          </button>
          <div className="font-mono text-sm text-muted">
            est. discovery: <span className="text-ink">~${discoverCost.toFixed(2)}</span>
            <span className="mx-2">·</span>
            est. outreach per company: <span className="text-ink">~$0.01</span>
          </div>
        </div>
      </form>

      <div className="card p-5 mb-6">
        <div className="flex items-baseline justify-between mb-2 flex-wrap gap-2">
          <div>
            <div className="label">Or import from xlsx</div>
            <p className="text-sm text-muted mt-1">
              Drop a Claude.ai-generated xlsx with columns: name, url, team_url, contact_url, contact_email, industry, hq_location, why_match.
              Already-seen companies will be skipped.
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
            disabled={importing}
            className="text-sm font-mono"
          />
        </div>
        {importing && <p className="text-sm text-muted font-mono">Parsing...</p>}
        {importStatus && (
          <div className={`mt-3 text-sm font-mono ${
            importStatus.kind === "error" ? "text-oxblood" : importStatus.kind === "warn" ? "text-amber" : "text-olive"
          }`}>
            {importStatus.lines.map((l, i) => <div key={i}>{l}</div>)}
          </div>
        )}
      </div>

      {searches.length > 0 && (
        <div className="card p-5 mb-6">
          <div className="label mb-2">Searches run</div>
          <ul className="space-y-1 font-mono text-sm">
            {searches.map((s, i) => <li key={i} className="text-muted">→ {s}</li>)}
          </ul>
        </div>
      )}

      {error && (
        <div className="card p-5 mb-6 border-oxblood">
          <div className="label text-oxblood mb-1">Error</div>
          <p>{error}</p>
        </div>
      )}

      {candidates.length > 0 && (
        <>
          <div className="flex items-baseline justify-between mb-3">
            <div className="label">{candidates.length} candidate{candidates.length === 1 ? "" : "s"}</div>
            <button onClick={exportCurrent} className="text-sm font-mono text-amber hover:underline">
              export current as xlsx →
            </button>
          </div>
          <div className="space-y-3">
            {candidates.map((c) => (
              <CandidateCard key={c.url} candidate={c}
                onFindingChange={(v) => updateCandidate(c.url, { finding: v })}
                onGenerate={() => generate(c)}
                onReroll={() => generate(c, true)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function CandidateCard({
  candidate, onFindingChange, onGenerate, onReroll,
}: {
  candidate: CandidateRow;
  onFindingChange: (v: string) => void;
  onGenerate: () => void;
  onReroll: () => void;
}) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="font-display text-xl">{candidate.name}</span>
            <span className="label">{candidate.industry}</span>
          </div>
          <p className="text-sm text-muted mb-2">{candidate.why_match}</p>
          <div className="flex gap-4 flex-wrap font-mono text-sm">
            <a href={candidate.url} target="_blank" rel="noopener noreferrer" className="text-amber hover:underline">
              site →
            </a>
            {candidate.team_url ? (
              <a href={candidate.team_url} target="_blank" rel="noopener noreferrer" className="text-olive hover:underline font-semibold">
                team page →
              </a>
            ) : (
              <span className="text-muted">no team page</span>
            )}
            {candidate.contact_url ? (
              <a href={candidate.contact_url} target="_blank" rel="noopener noreferrer" className="text-amber hover:underline">
                contact page →
              </a>
            ) : (
              <span className="text-muted">no contact page</span>
            )}
            {candidate.contact_email && (
              <a href={`mailto:${candidate.contact_email}`} className="text-amber hover:underline">
                {candidate.contact_email}
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-rule">
        <label className="label block mb-1">Optional: one-line observation (will be embedded in the emails)</label>
        <input
          type="text"
          placeholder="e.g., the leadership row is mismatched lighting and clearly different sessions"
          value={candidate.finding}
          onChange={(e) => onFindingChange(e.target.value)}
          className="mb-3"
        />
        <div className="flex items-center gap-3 flex-wrap">
          {!candidate.variants && (
            <button onClick={onGenerate} disabled={candidate.generating} className="btn-primary">
              {candidate.generating ? "Generating..." : "Generate outreach"}
            </button>
          )}
          {candidate.variants && (
            <>
              <button onClick={onReroll} disabled={candidate.generating} className="btn-secondary">
                {candidate.generating ? "Rerolling..." : "Reroll variants"}
              </button>
              <span className="text-xs text-muted font-mono">
                {candidate.finding ? "using your observation" : "using generic refresh framing"}
              </span>
            </>
          )}
        </div>
      </div>

      {candidate.variants && (
        <div className="mt-5 space-y-3">
          {candidate.variants.map((v) => <VariantBlock key={v.tone} variant={v} />)}
        </div>
      )}
    </div>
  );
}

function VariantBlock({ variant }: { variant: OutreachVariant }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    const full = `Subject: ${variant.subject}\n\n${variant.body}`;
    navigator.clipboard.writeText(full);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }
  return (
    <div className="border border-rule rounded p-4 bg-cream">
      <div className="flex items-center justify-between mb-3">
        <div className="label">{variant.tone}</div>
        <button onClick={copy} className="text-sm font-mono hover:text-amber">
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <div className="font-mono text-sm mb-2"><strong>Subject:</strong> {variant.subject}</div>
      <div className="whitespace-pre-wrap text-sm leading-relaxed">{variant.body}</div>
    </div>
  );
}
