# HDP Prospect Finder

Internal tool for Henry David Photography. Two modes:

1. **Analyze a URL** — paste a company website, get fit-scored report + visual audit + contact target + three drafted outreach emails
2. **Find prospects** — type a city, Claude searches the web for ICP-matched companies, then analyzes the ones you select

## Run locally

```bash
# 1. Fill in .env.local (use .env.example as template)
#    - ANTHROPIC_API_KEY (required)
#    - APP_PASSWORD (required, your login password)
#    - COOKIE_SECRET (required, 32+ random chars)
#    - JINA_API_KEY (optional, only if Jina Reader rate-limits)

# 2. Install + run
npm install
npm run dev
# → http://localhost:3000
```

First load redirects to `/login` — enter `APP_PASSWORD`, you're in.

## Costs (rough)

- Discovery: ~$0.10–0.15 per city (5–8 web searches + Sonnet)
- Analysis: ~$0.10–0.15 per company (Haiku for business + Sonnet vision for headshots + Sonnet for outreach)
- A 25-prospect St. Louis session: **~$3–4 total**

## Project layout

```
app/
  page.tsx              landing
  analyze/page.tsx      single-URL flow with streaming progress
  discover/page.tsx     city → candidate list
  batch/page.tsx        analyze the selected candidates in parallel
  login/page.tsx        password gate
  api/
    analyze/route.ts    SSE pipeline for one URL
    discover/route.ts   SSE pipeline for city discovery
    image-proxy/route.ts  CORS-free image fetch
    login/route.ts      session cookie issuance
components/
  ReportCard.tsx        verdict + business + visual + contact + variants
lib/
  fetch-jina.ts         Jina Reader wrapper, retries on 429
  extract-team.ts       finds team page from homepage markdown
  extract-images.ts     scores headshot-shaped image URLs
  fetch-image-base64.ts server-side image download for vision
  score-business.ts     Haiku, text-only fit scoring
  score-visual.ts       Sonnet vision, set-level consistency rubric
  contact-target.ts     title matrix + LinkedIn search URL builder
  outreach-banks.ts     subject/opening/bridge/benefit/CTA banks per tone
  build-variants.ts     seeded shuffle, three drafted emails
  discover-prospects.ts Anthropic web_search → ICP-matched candidates
  anthropic-client.ts   shared client + JSON extractor + em-dash sanitizer
  auth.ts               HMAC session cookie helpers
  types.ts              shared types
middleware.ts           password gate
```

## Deploy to Vercel

```bash
git push
# In Vercel: import repo, paste the four env vars, deploy.
# On Hobby plan, function timeout is 10s — bump /api/analyze to Pro (60s+) or chunk further.
```

## Known gaps / v1.1+

- Email enrichment (Apollo / Hunter)
- Persistent storage of past audits
- CSV import for manual lead lists
- Outreach send tracking
- Auto-followup drafting
- Browser extension to run on the current tab
