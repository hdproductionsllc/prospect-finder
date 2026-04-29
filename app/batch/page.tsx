"use client";

import { useEffect, useState } from "react";
import type { AnalyzeResult } from "@/lib/types";

interface RowState {
  url: string;
  status: "pending" | "running" | "done" | "failed";
  result?: AnalyzeResult;
  error?: string;
}

const CONCURRENCY = 1;

export default function BatchPage() {
  const [rows, setRows] = useState<RowState[]>([]);
  const [started, setStarted] = useState(false);
  const [sortKey, setSortKey] = useState<"fit" | "visual" | "default">("default");

  useEffect(() => {
    const raw = sessionStorage.getItem("hdp_batch_urls");
    if (!raw) return;
    try {
      const urls: string[] = JSON.parse(raw);
      setRows(urls.map((url) => ({ url, status: "pending" })));
    } catch {
      // ignore
    }
  }, []);

  async function analyzeOne(url: string): Promise<AnalyzeResult | null> {
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      if (!res.body) throw new Error("no stream");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let result: AnalyzeResult | null = null;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const json = JSON.parse(line.slice(6));
          if (json.type === "result") result = json.data;
          if (json.type === "error") throw new Error(json.message);
        }
      }
      return result;
    } catch (err) {
      throw err instanceof Error ? err : new Error(String(err));
    }
  }

  async function runAll() {
    setStarted(true);
    const queue = rows.map((r, i) => ({ url: r.url, idx: i }));

    async function worker() {
      while (queue.length > 0) {
        const item = queue.shift();
        if (!item) break;
        setRows((prev) => prev.map((r, i) => (i === item.idx ? { ...r, status: "running" } : r)));
        try {
          const result = await analyzeOne(item.url);
          setRows((prev) =>
            prev.map((r, i) =>
              i === item.idx ? { ...r, status: result ? "done" : "failed", result: result || undefined } : r,
            ),
          );
        } catch (err) {
          setRows((prev) =>
            prev.map((r, i) =>
              i === item.idx
                ? { ...r, status: "failed", error: err instanceof Error ? err.message : "failed" }
                : r,
            ),
          );
        }
      }
    }

    await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  }

  const sorted = [...rows].sort((a, b) => {
    if (sortKey === "fit") return (b.result?.business.fit_score ?? -1) - (a.result?.business.fit_score ?? -1);
    if (sortKey === "visual") return (b.result?.visual.overall_score ?? -1) - (a.result?.visual.overall_score ?? -1);
    return 0;
  });

  if (rows.length === 0) {
    return (
      <div>
        <h1 className="font-display text-4xl mb-4">Batch analyze</h1>
        <p className="text-muted">No URLs queued. Use <a href="/discover" className="text-amber underline">Find prospects</a> to build a list.</p>
      </div>
    );
  }

  const doneCount = rows.filter((r) => r.status === "done").length;
  const failedCount = rows.filter((r) => r.status === "failed").length;
  const runningCount = rows.filter((r) => r.status === "running").length;

  return (
    <div>
      <div className="flex items-baseline justify-between mb-6">
        <div>
          <h1 className="font-display text-4xl">Batch analyze</h1>
          <p className="text-muted mt-1 font-mono text-sm">
            {doneCount} done · {runningCount} running · {failedCount} failed · {rows.length - doneCount - failedCount - runningCount} pending
          </p>
        </div>
        <div className="flex gap-3">
          {!started && (
            <div className="flex items-center gap-3">
              <span className="font-mono text-sm text-muted">
                est. ~${(rows.length * 0.15).toFixed(2)}
              </span>
              <button onClick={runAll} className="btn-primary">
                Analyze all ({rows.length})
              </button>
            </div>
          )}
          {started && (
            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as "fit" | "visual" | "default")}
              className="bg-paper border border-rule px-3 py-2 rounded text-sm font-mono"
            >
              <option value="default">Order: discovered</option>
              <option value="fit">Order: fit score</option>
              <option value="visual">Order: visual score</option>
            </select>
          )}
        </div>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-rule label">
              <th className="text-left p-3 w-8"></th>
              <th className="text-left p-3">Company</th>
              <th className="text-left p-3 w-20">Fit</th>
              <th className="text-left p-3 w-20">Visual</th>
              <th className="text-left p-3 w-32">Verdict</th>
              <th className="text-left p-3">Title</th>
              <th className="text-left p-3 w-24"></th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <Row key={r.url} row={r} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Row({ row }: { row: RowState }) {
  const r = row.result;
  const status =
    row.status === "running" ? "bg-amber animate-pulse"
    : row.status === "done" ? "bg-olive"
    : row.status === "failed" ? "bg-oxblood"
    : "bg-rule";

  return (
    <tr className="border-b border-rule last:border-b-0 align-top">
      <td className="p-3"><span className={`inline-block w-2 h-2 rounded-full ${status}`} /></td>
      <td className="p-3">
        <div className="font-display">{r?.company.name || hostname(row.url)}</div>
        <a href={row.url} target="_blank" rel="noopener noreferrer" className="text-xs text-amber font-mono break-all">{row.url}</a>
        {row.error && <div className="text-xs text-oxblood mt-1">{row.error}</div>}
      </td>
      <td className="p-3 font-mono">{r ? r.business.fit_score : "—"}</td>
      <td className="p-3 font-mono">{r ? r.visual.overall_score : "—"}</td>
      <td className="p-3">
        {r && (
          <span className={`label ${
            r.business.decision === "PURSUE" ? "text-olive" : r.business.decision === "MAYBE" ? "text-amber" : "text-oxblood"
          }`}>
            {r.business.decision}
          </span>
        )}
      </td>
      <td className="p-3 font-mono text-sm">{r?.contact.primary_title || "—"}</td>
      <td className="p-3">
        {r && (
          <a
            href={r.contact.linkedin_search_urls[0]?.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-amber text-sm hover:underline"
          >
            LinkedIn →
          </a>
        )}
      </td>
    </tr>
  );
}

function hostname(url: string): string {
  try { return new URL(url).hostname; } catch { return url; }
}
