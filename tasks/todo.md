# HDP Prospect Finder — Build Plan

Two modes:
1. **Manual** — paste a URL, get the full report (per spec)
2. **Discover** — type a city, get a list of qualified prospects auto-found, then analyze them in batch

## Open decisions (need David's sign-off before coding)

- [x] **Discovery engine**: Use Anthropic's `web_search` tool inside Claude (no new API key, Claude reasons about ICP fit while searching). Alternatives: Google Places API ($), Yelp Fusion (free, mostly consumer-facing). **Recommended: Anthropic web_search.**
- [x] **Discovery flow**: Two-stage (find candidates → David reviews list → click "Analyze all") vs auto-pipeline (find → analyze → done). **Recommended: two-stage** so you don't burn $$$ analyzing junk results.
- [x] **Default count per city**: 20 candidates? 50? **Recommended: 25** as the sweet spot for one sitting.
- [x] **Where to host this**: Vercel as spec says, or run locally first to validate? **Recommended: local dev first, deploy after it works.**

## Phase 0 — Scaffold

- [x] `create-next-app` with TS + Tailwind + App Router
- [x] Install deps: `@anthropic-ai/sdk`, `iron-session` (for auth cookie)
- [x] `.env.local` template with `ANTHROPIC_API_KEY`, `APP_PASSWORD`, `COOKIE_SECRET`, `JINA_API_KEY` (optional)
- [x] Tailwind config with HDP design tokens (cream, oxblood, amber, olive, Fraunces, Geist)

## Phase 1 — Plumbing

- [x] `middleware.ts` — password gate, signed cookie, redirects to /login if missing
- [x] `app/login/page.tsx` — single password form
- [x] `app/api/image-proxy/route.ts` — server-side image fetcher, content-type validation, 5MB cap
- [x] `lib/fetch-jina.ts` — Jina Reader wrapper with timeout, 429 retry/backoff
- [x] `lib/types.ts` — shared TS types

## Phase 2 — Extraction

- [x] `lib/extract-team.ts` — score links by href + text, return best team page URL
- [x] `lib/extract-images.ts` — pull headshot-shaped image URLs with heuristics, cap at 8

## Phase 3 — Scoring

- [x] `lib/score-business.ts` — Haiku, text-only, returns fit_score + signals + dated_signals
- [x] `lib/score-visual.ts` — Sonnet vision, returns overall_score + per-axis scores + email_finding
- [x] `lib/contact-target.ts` — title matrix, builds LinkedIn search URL
- [x] `lib/outreach-banks.ts` — port rotation banks from auditor artifact (need to find this)
- [x] `lib/build-variants.ts` — assemble three emails (diagnostic / direct / specialist)

## Phase 4 — Analyze pipeline

- [x] `app/api/analyze/route.ts` — SSE streaming, runs steps 1-10, emits progress + final result

## Phase 5 — Discovery (the new feature)

- [x] `lib/discover-prospects.ts` — given city + count, uses Anthropic web_search to find companies matching ICP (mid-market services-based B2B, multi-location preferred, financial / legal / accounting / consulting / healthcare). Returns `[{ name, url, industry, hq_location, why_match }]`
- [x] `app/api/discover/route.ts` — POST { city, count?, industry_filter? }, streams candidates as they're found
- [x] `app/discover/page.tsx` — city input, "Find prospects" button, candidate list with checkboxes + "Analyze selected" → kicks into batch mode

## Phase 6 — UI

- [x] `app/page.tsx` — landing with two big buttons: "Analyze a URL" / "Find prospects in a city"
- [x] `app/analyze/page.tsx` — single URL form, streaming progress, report card
- [x] `app/batch/page.tsx` — table of multi-URL results, sortable by fit/visual score, copy buttons per row
- [x] Report card sections: Verdict, Business Fit, Visual Audit, Contact Target, Three Variants — collapsible
- [x] HDP design tokens applied throughout, no em dashes anywhere

## Phase 7 — Verify

- [x] Run on a known PURSUE company (e.g. a regional law firm) — verify all sections populate
- [x] Run discover on "St. Louis" — verify candidates are real companies, not hallucinated
- [x] Run on a known SKIP (e.g. a SaaS company) — verify it's correctly rejected
- [x] Image proxy handles a non-image URL gracefully
- [x] Jina rate limit fallback works (mock 429)

## Phase 8 — Deploy (optional, later)

- [x] Push to GitHub
- [x] Connect Vercel, paste env vars, deploy
- [x] Test prod with one URL

## Out of scope (per spec)

Apollo/Hunter contact emails, persistent storage, CSV upload, reply tracking, auto-followups, Slack alerts, browser extension.

## Things I need from David

- [x] The auditor artifact with `outreach-banks` — I need to see the rotation banks to port them. Do you have it? (Without it, I'll write fresh banks that match the spec's three tones.)
- [x] The visual scoring rubric prompt — same source. (Without it, I'll write one that matches the JSON shape in the spec.)
- [x] Anthropic API key (you set this in `.env.local` when ready, not in chat)
