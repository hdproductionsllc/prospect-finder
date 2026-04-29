import { NextRequest, NextResponse } from "next/server";
import { generateOutreach } from "@/lib/generate-outreach";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const companyName: string | undefined = body?.company_name;
  const industry: string | undefined = body?.industry;
  const finding: string = body?.finding ?? "";
  const rerollNonce: number | undefined = body?.reroll_nonce;

  if (!companyName) {
    return NextResponse.json({ error: "company_name required" }, { status: 400 });
  }

  try {
    const variants = await generateOutreach({
      companyName,
      industry: industry || "professional services",
      finding,
      rerollNonce,
    });
    return NextResponse.json({ variants });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "outreach generation failed" },
      { status: 500 },
    );
  }
}
