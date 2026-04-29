# HDP Prospect Finder

Build spec for Claude Code. Internal tool for Henry David Photography that takes a company URL and returns a fit-scored prospect report with calibrated outreach. Replaces manual research for enterprise corporate headshot sales outreach.

## Goal in one sentence

Paste a URL, get back: is this company worth pitching, what's wrong with their current headshots, who to contact, and three ready-to-send emails.

## Tech stack

- **Framework:** Next.js 14 App Router, TypeScript
- **Styling:** Tailwind CSS
- **Hosting:** Vercel
- **AI:** Anthropic API, `claude-sonnet-4-5` for analysis, `claude-haiku-4-5` for cheap passes
- **Web fetch:** Jina Reader (`https://r.jina.ai/{url}`) for CORS-free clean markdown extraction. No API key required for basic use; rate-limited. If hitting limits, get a free key at jina.ai and add `Authorization: Bearer {key}` header.
- **State:** None server-side. Session-only in browser. No DB needed for v1.
- **Auth:** Single shared password via env var, checked in middleware. Internal tool, low security bar.

## Repo layout

```
hdp-prospect-finder/
  app/
    page.tsx                  # Single-URL mode (primary UI)
    batch/page.tsx            # Batch mode (paste list, get table)
    api/
      analyze/route.ts        # Main pipeline endpoint
      image-proxy/route.ts    # Server-side image fetcher (CORS workaround)
    layout.tsx
    globals.css
  lib/
    fetch-jina.ts             # Jina Reader wrapper
    extract-team.ts           # Find team page from homepage
    extract-images.ts         # Pull headshot-shaped image URLs from markdown
    score-business.ts         # Business fit scoring (text-only, Haiku)
    score-visual.ts           # Visual consistency scoring (vision, Sonnet)
    contact-target.ts         # Title targeting + LinkedIn URL builder
    outreach-banks.ts         # Rotation banks (port from artifact)
    build-variants.ts         # Email assembly
    types.ts
  middleware.ts               # Password gate
  .env.local
  README.md
```

## Architecture / data flow

```
URL in
  ↓
[1] Fetch homepage via Jina → clean markdown
  ↓
[2] Extract: company name, description, team page link, careers link, locations, copyright year
  ↓
[3] Fetch team/about page via Jina → markdown + image URL list
  ↓
[4] Score business fit (Haiku, text-only)
    - Multi-location? Professional services / finance / healthcare?
    - Has careers page? Has leadership section? Visible logos?
    - Score 0-100, decision: PURSUE / SKIP / MAYBE
  ↓
[5] Filter headshot-shaped image URLs from team page
    - Heuristics: square-ish aspect (from URL params), filename hints
      (team, staff, headshot, leadership, bio, person, profile, _hs, _ph),
      proximity to person-name patterns in markdown
    - Cap at 8 images
  ↓
[6] Fetch each via /api/image-proxy → base64
  ↓
[7] Score visual consistency (Sonnet vision)
    - Same rubric as previous artifact: bg/lighting/framing/color/resolution
    - Returns scores + observed findings + email_finding phrase
  ↓
[8] Identify dated-ness signals
    - Copyright year (extracted in step 2)
    - Stock-photo language patterns ("our team is committed to...")
    - Generic vendor headshot tells (varied backgrounds = multiple sessions
      over years, mismatched eras)
  ↓
[9] Build contact target
    - Recommended title sequence (primary + 2 backups)
    - Pre-built LinkedIn search URLs
  ↓
[10] Generate three outreach variants from rotation banks (port from artifact)
  ↓
[11] Render report
```

## Build phases (do these in order)

### Phase 1: Plumbing

1. `create-next-app` with TypeScript, Tailwind, App Router
2. Add `middleware.ts` with simple password gate (form on `/login`, sets a signed cookie, blocks all other routes if missing)
3. Build `/api/image-proxy` first — it just fetches a URL server-side and returns the bytes with the right content-type. This solves the CORS problem for any image URL.
4. Build `lib/fetch-jina.ts`. Wrap `r.jina.ai/{url}` with timeout, error handling, and a retry on 429.

### Phase 2: Extraction

5. `lib/extract-team.ts`: from homepage markdown, find the most likely team page link. Score links by: does href contain `team|about|people|leadership|our-team|about-us`? Does the link text match? Return the best one absolute-resolved against the input URL.
6. `lib/extract-images.ts`: from team page markdown, extract image URLs and their nearby alt text or surrounding paragraph. Filter to likely headshots (see heuristics in step 5 of data flow). Return up to 8 with metadata.

### Phase 3: Scoring

7. `lib/score-business.ts`: text-only call to Haiku with a tight prompt. Returns JSON: `{ fit_score, decision, signals: { multi_location, leadership_visible, careers_page, industry_match, size_estimate, copyright_year }, dated_signals: [string] }`. Industry match = boolean for: financial services, professional services (law/accounting/consulting), healthcare, or other services-based B2B. Reject e-commerce, SaaS-only with no offices, single-location retail.
8. `lib/score-visual.ts`: vision call to Sonnet with all extracted images. Uses the same rubric as the auditor artifact. Returns `{ overall_score, scores: {...}, findings: [...], email_finding }`.

### Phase 4: Contact + Outreach

9. `lib/contact-target.ts`: based on industry and size, pick the right title to target. See "Title targeting matrix" below. Build a LinkedIn search URL of the form `https://www.linkedin.com/search/results/people/?keywords=%22{title}%22%20%22{company}%22&origin=GLOBAL_SEARCH_HEADER` with proper encoding.
10. `lib/outreach-banks.ts` + `lib/build-variants.ts`: port directly from the auditor artifact. Same banks. Same three tones (Diagnostic / Direct / Specialist).

### Phase 5: UI

11. Single-page form on `/`. URL input, Run button. Show streaming progress (steps 1-10 with checkmarks) during analysis.
12. Report card with sections: Verdict, Business Fit, Visual Audit, Contact Target, Three Outreach Variants. Each section collapsible. Copy buttons on the variant blocks.
13. Batch mode at `/batch` (Phase 5b, optional v1.1): textarea for 10-50 URLs, runs them in parallel with concurrency cap of 3, renders a sortable table with `Verdict | Fit Score | Visual Score | Title to Target | Actions`.

### Phase 6: Deploy

14. Push to GitHub. Connect Vercel. Set env vars. Done.

## API route details

### `POST /api/analyze`

**Request:**
```typescript
{ url: string }
```

**Response (streaming, Server-Sent Events):**
```typescript
// Progress events
{ type: 'step', step: number, label: string, status: 'running' | 'done' | 'failed' }

// Final event
{
  type: 'result',
  data: {
    company: { name, description, url, locations, copyright_year },
    business: { fit_score, decision, signals, dated_signals, reasoning },
    visual: { overall_score, scores, findings, email_finding, image_count },
    contact: { primary_title, backup_titles, linkedin_search_urls },
    variants: [
      { tone: 'diagnostic', subject, body },
      { tone: 'direct', subject, body },
      { tone: 'specialist', subject, body }
    ]
  }
}
```

Use Vercel's Edge runtime if possible, but Node runtime is fine. Streaming via SSE keeps the UI responsive (this pipeline takes 15-30s end to end).

### `GET /api/image-proxy?url={encoded}`

Fetches the URL server-side, validates content-type starts with `image/`, returns the bytes. Add `Cache-Control: public, max-age=3600`. Hard cap response size at 5MB. Reject anything that 4xx/5xx upstream.

## Title targeting matrix

Use this in `lib/contact-target.ts`. Pick primary based on the strongest available signal. Always provide three titles (primary + 2 backups).

| Industry / Signal | Primary title | Backup 1 | Backup 2 |
|---|---|---|---|
| Financial services, multi-location | Director of Marketing | Head of Communications | Chief Marketing Officer |
| Professional services (law, accounting, consulting) | Chief Marketing Officer | Director of Marketing | Marketing Manager |
| Healthcare systems, hospitals | Director of Communications | Marketing Director | Chief Communications Officer |
| Heavy careers/jobs presence | Director of Talent Acquisition | Head of People | Employer Brand Manager |
| Mid-market, no clear marketing signal | Chief Operating Officer | Director of HR | Head of People |
| Visible "our team" page with photos | Marketing Director | Communications Manager | Office Manager |

Generic backups always include: Marketing Director, Communications Manager, HR Director.

## Scoring rubrics

### Business fit (Haiku prompt)

System: You evaluate companies as candidates for an enterprise corporate headshot service. The service is premium ($750+/person, $2K+ location minimum), no subcontracting, single photographer travels to client sites. Best fits are mid-market to enterprise, services-based B2B with visible team pages and ideally multiple offices. Worst fits are e-commerce, pure SaaS with no human-facing brand, single-location retail, sole proprietorships.

Score 0-100. Return:
```json
{
  "fit_score": 78,
  "decision": "PURSUE",
  "signals": {
    "multi_location": true,
    "leadership_visible": true,
    "careers_page": true,
    "industry": "financial services",
    "industry_match": true,
    "size_estimate": "200-1000 employees",
    "copyright_year": 2019
  },
  "dated_signals": [
    "Copyright year is 2019, suggesting site has not been refreshed in 5+ years",
    "Hero image uses stock photography rather than original team imagery",
    "Team bios use generic corporate-speak phrases like 'committed to excellence'"
  ],
  "reasoning": "Two-sentence summary of why this is or is not a fit."
}
```

Decision values: `PURSUE` (75+), `MAYBE` (50-74), `SKIP` (<50).

### Visual consistency (Sonnet vision)

Reuse the prompt from the auditor artifact. Same rubric. Same JSON shape.

## Outreach rotation banks

Port directly from the auditor artifact. Same three tones (Diagnostic / Direct / Specialist), same banks for subjects, openings, bridges, benefits leads, benefits, CTAs, and soft closes. Same `buildVariant` and `generateAllVariants` functions. Same seed-based shuffle so users can reroll if a variant doesn't land.

## Environment variables

```bash
# .env.local
ANTHROPIC_API_KEY=sk-ant-...
JINA_API_KEY=                 # optional, only if hitting rate limits
APP_PASSWORD=                 # for the password gate
COOKIE_SECRET=                # random 32+ char string for signed cookies
```

## Design tokens

Match the HDP brand language already used in the auditor artifact. Cream paper background, oxblood / amber / olive for status colors, Fraunces for display, Geist for body, JetBrains Mono for labels. No em dashes anywhere in generated copy.

```css
:root {
  --cream: #f5f2ec;
  --paper: #fbf9f4;
  --ink: #1a1a1a;
  --muted: #6b6963;
  --rule: #d9d4c8;
  --oxblood: #7a1d1d;
  --amber: #a87c3a;
  --olive: #4a5d2a;
}
```

## Deploy steps

```bash
# Local
npm install
cp .env.example .env.local   # fill in keys
npm run dev

# Production
git push origin main
# In Vercel dashboard: import repo, paste env vars, deploy
```

Vercel function timeout: bump to 60s on Pro plan (default 10s on Hobby will not work — the analyze pipeline needs ~20s). If staying on Hobby, switch the analyze route to fully streaming and chunk the work.

## Out of scope for v1

These get added in v1.1+ if the tool earns its keep:

- Apollo / Hunter integration for actual contact email enrichment
- Persistent storage of past audits (Vercel Postgres or KV)
- Lead list import (CSV upload)
- Outreach send tracking, reply tracking
- Auto-followup drafting after N days no reply
- Slack notification when a high-fit prospect is found
- Browser extension version that runs on the current tab

## Key implementation gotchas

1. **Jina Reader rate limits.** Free tier is generous but not infinite. Add exponential backoff on 429. If David runs the tool heavily, sign up at jina.ai for a free API key, set `JINA_API_KEY` env var, the wrapper reads it.
2. **Image URL filtering is the hardest part.** Many team pages use background CSS images, lazy-loaded srcsets, or image CDNs that obscure the real URL. If extraction returns fewer than 4 images, the visual analysis will be unreliable — surface this in the UI as "low image confidence" rather than scoring it anyway.
3. **Some sites block Jina Reader.** Mostly enterprise sites with WAFs. If Jina returns empty or an error page, fall back to telling the user "this site isn't crawlable, manual review needed" rather than scoring with no data.
4. **Don't generate em dashes anywhere in outreach output.** Hard rule for HDP. Add a string sanitizer that replaces `—` with `, ` post-generation as a safety net.
5. **Sign emails as "David Hamilton / Henry David Photography"**, never "Henry."

## What this replaces

This replaces the workflow of: manually visiting prospect sites, eyeballing team pages, deciding if they're worth pitching, hunting for the right person on LinkedIn, then writing a custom email. The tool collapses that to one paste-and-wait. Goal is 10-15 qualified prospects identified per hour instead of 2-3.

## What "done" looks like

- Paste `https://example-corp.com` into the input
- 20 seconds later, see: PURSUE verdict, fit score 82, visual score 41 (FRAGMENTED), three findings about specific lighting/background variation, "Director of Communications" as primary contact target with a LinkedIn search URL pre-built, three outreach variants with the visual finding embedded naturally in each
- Click Copy on the variant that fits, click the LinkedIn URL, send

That's the loop. Build for that loop.
