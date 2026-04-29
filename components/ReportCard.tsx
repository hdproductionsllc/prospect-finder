"use client";

import { useState } from "react";
import type { AnalyzeResult, OutreachVariant } from "@/lib/types";

export function ReportCard({ result }: { result: AnalyzeResult }) {
  return (
    <div className="space-y-4">
      <Verdict result={result} />
      <Section title="Business fit" defaultOpen>
        <BusinessSection result={result} />
      </Section>
      <Section title="Visual audit">
        <VisualSection result={result} />
      </Section>
      <Section title="Contact target">
        <ContactSection result={result} />
      </Section>
      <Section title="Outreach variants" defaultOpen>
        <VariantsSection variants={result.variants} />
      </Section>
    </div>
  );
}

function Verdict({ result }: { result: AnalyzeResult }) {
  const decision = result.business.decision;
  const color =
    decision === "PURSUE" ? "text-olive" : decision === "MAYBE" ? "text-amber" : "text-oxblood";
  return (
    <div className="card p-6">
      <div className="flex items-baseline justify-between flex-wrap gap-3">
        <div>
          <div className="label mb-1">Verdict</div>
          <h2 className="font-display text-3xl">
            <span className={color}>{decision}</span>
            <span className="text-muted text-xl ml-3">{result.company.name}</span>
          </h2>
        </div>
        <div className="flex gap-3 font-mono text-sm">
          <Pill label="Fit" value={result.business.fit_score} />
          <Pill label="Visual" value={result.visual.overall_score} verdict={result.visual.verdict} />
        </div>
      </div>
      {result.company.description && <p className="text-muted mt-3">{result.company.description}</p>}
      <p className="mt-4">{result.business.reasoning}</p>
    </div>
  );
}

function Pill({ label, value, verdict }: { label: string; value: number; verdict?: string }) {
  return (
    <div className="text-center">
      <div className="label">{label}</div>
      <div className="text-2xl font-display">{value}</div>
      {verdict && verdict !== "INSUFFICIENT_DATA" && <div className="text-xs text-muted mt-0.5">{verdict}</div>}
    </div>
  );
}

function Section({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="card">
      <button onClick={() => setOpen(!open)} className="w-full text-left p-5 flex items-center justify-between">
        <h3 className="font-display text-xl">{title}</h3>
        <span className="text-muted">{open ? "−" : "+"}</span>
      </button>
      {open && <div className="px-5 pb-5">{children}</div>}
    </div>
  );
}

function BusinessSection({ result }: { result: AnalyzeResult }) {
  const s = result.business.signals;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <SignalRow label="Industry" value={s.industry} match={s.industry_match} />
        <SignalRow label="Size" value={s.size_estimate} />
        <SignalRow label="Multi-location" value={s.multi_location ? "Yes" : "No"} match={s.multi_location} />
        <SignalRow label="Leadership visible" value={s.leadership_visible ? "Yes" : "No"} match={s.leadership_visible} />
        <SignalRow label="Careers page" value={s.careers_page ? "Yes" : "No"} match={s.careers_page} />
        <SignalRow label="Copyright year" value={s.copyright_year ? String(s.copyright_year) : "Unknown"} />
      </div>
      {result.business.dated_signals.length > 0 && (
        <div>
          <div className="label mb-2">Dated signals</div>
          <ul className="space-y-1.5 list-disc pl-5 text-sm">
            {result.business.dated_signals.map((d, i) => <li key={i}>{d}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

function SignalRow({ label, value, match }: { label: string; value: string; match?: boolean }) {
  const color = match === true ? "text-olive" : match === false ? "text-oxblood" : "text-ink";
  return (
    <div>
      <div className="label">{label}</div>
      <div className={`font-mono text-sm ${color}`}>{value}</div>
    </div>
  );
}

function VisualSection({ result }: { result: AnalyzeResult }) {
  const v = result.visual;
  if (v.verdict === "INSUFFICIENT_DATA") {
    return (
      <div>
        <p className="text-amber font-mono text-sm mb-2">Low image confidence ({v.image_count} images extracted)</p>
        <p className="text-muted">{v.findings.join(" ")}</p>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <ScoreRow label="Background" value={v.scores.background} />
        <ScoreRow label="Lighting" value={v.scores.lighting} />
        <ScoreRow label="Framing" value={v.scores.framing} />
        <ScoreRow label="Color" value={v.scores.color} />
        <ScoreRow label="Resolution" value={v.scores.resolution} />
      </div>
      <div>
        <div className="label mb-2">Findings</div>
        <ul className="space-y-1.5 list-disc pl-5 text-sm">
          {v.findings.map((f, i) => <li key={i}>{f}</li>)}
        </ul>
      </div>
      {v.email_finding && (
        <div className="border-l-2 border-amber pl-4 py-1">
          <div className="label mb-1">Email-ready finding</div>
          <p className="italic">{v.email_finding}</p>
        </div>
      )}
    </div>
  );
}

function ScoreRow({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className="font-mono text-lg">{value}<span className="text-muted text-sm">/20</span></div>
    </div>
  );
}

function ContactSection({ result }: { result: AnalyzeResult }) {
  const c = result.contact;
  return (
    <div className="space-y-3">
      <div>
        <div className="label">Primary title to target</div>
        <div className="font-mono text-lg">{c.primary_title}</div>
      </div>
      <div>
        <div className="label mb-1">LinkedIn searches</div>
        <ul className="space-y-1.5 text-sm">
          {c.linkedin_search_urls.map((l) => (
            <li key={l.title}>
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="text-amber hover:underline font-mono">
                {l.title} →
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function VariantsSection({ variants }: { variants: OutreachVariant[] }) {
  return (
    <div className="space-y-4">
      {variants.map((v) => <VariantBlock key={v.tone} variant={v} />)}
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
