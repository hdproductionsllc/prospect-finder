"use client";

import { useState } from "react";
import type { AnalyzeResult } from "@/lib/types";
import { ReportCard } from "@/components/ReportCard";

interface Step {
  step: number;
  label: string;
  status: "running" | "done" | "failed";
}

export default function AnalyzePage() {
  const [url, setUrl] = useState("");
  const [running, setRunning] = useState(false);
  const [steps, setSteps] = useState<Step[]>([]);
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(e?: React.FormEvent) {
    e?.preventDefault();
    if (!url.trim() || running) return;
    setRunning(true);
    setSteps([]);
    setResult(null);
    setError(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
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
          if (json.type === "step") {
            setSteps((prev) => {
              const next = prev.filter((s) => s.step !== json.step);
              next.push({ step: json.step, label: json.label, status: json.status });
              next.sort((a, b) => a.step - b.step);
              return next;
            });
          } else if (json.type === "result") {
            setResult(json.data);
          } else if (json.type === "error") {
            setError(json.message);
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Run failed");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div>
      <h1 className="font-display text-4xl mb-6">Analyze a URL</h1>

      <form onSubmit={run} className="flex gap-3 mb-8">
        <input
          type="url"
          required
          placeholder="https://example-corp.com"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          disabled={running}
          className="flex-1"
        />
        <button type="submit" disabled={running} className="btn-primary whitespace-nowrap">
          {running ? "Analyzing..." : "Run"}
        </button>
      </form>

      {steps.length > 0 && (
        <div className="card p-5 mb-6">
          <div className="label mb-3">Progress</div>
          <ul className="space-y-1.5">
            {steps.map((s) => (
              <li key={s.step} className="flex items-center gap-3 font-mono text-sm">
                <StatusDot status={s.status} />
                <span className={s.status === "running" ? "text-ink" : "text-muted"}>
                  {String(s.step).padStart(2, "0")} {s.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && (
        <div className="card p-5 mb-6 border-oxblood">
          <div className="label text-oxblood mb-1">Error</div>
          <p>{error}</p>
        </div>
      )}

      {result && <ReportCard result={result} />}
    </div>
  );
}

function StatusDot({ status }: { status: "running" | "done" | "failed" }) {
  const color = status === "done" ? "bg-olive" : status === "failed" ? "bg-oxblood" : "bg-amber animate-pulse";
  return <span className={`inline-block w-2 h-2 rounded-full ${color}`} />;
}
