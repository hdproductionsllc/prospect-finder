import { NextRequest, NextResponse } from "next/server";
import { getSeenSummary, getSeenEntries, getSeenDomains, addSeenProspects, clearSeenProspects } from "@/lib/seen-prospects";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  if (req.nextUrl.searchParams.get("detail") === "1") {
    const entries = await getSeenEntries();
    return NextResponse.json({ entries });
  }
  const summary = await getSeenSummary();
  return NextResponse.json(summary);
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const candidates: { name: string; url: string }[] | undefined = body?.candidates;
  if (!Array.isArray(candidates)) {
    return NextResponse.json({ error: "candidates array required" }, { status: 400 });
  }

  const seenBefore = await getSeenDomains();
  const filterDupes = body?.filter_duplicates !== false;

  const newOnes = filterDupes
    ? candidates.filter((c) => {
        try {
          const domain = new URL(c.url).hostname.replace(/^www\./, "").toLowerCase();
          return !seenBefore.has(domain);
        } catch {
          return false;
        }
      })
    : candidates;

  const added = await addSeenProspects(newOnes);
  return NextResponse.json({ ok: true, added, kept: newOnes.length, skipped: candidates.length - newOnes.length });
}

export async function DELETE() {
  const cleared = await clearSeenProspects();
  return NextResponse.json({ ok: true, cleared });
}
