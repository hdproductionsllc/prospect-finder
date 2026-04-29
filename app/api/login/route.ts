import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, cookieOptions, signSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const password: string | undefined = body?.password;

  if (!process.env.APP_PASSWORD) {
    return NextResponse.json({ ok: false, error: "server not configured" }, { status: 500 });
  }
  if (!password || password !== process.env.APP_PASSWORD) {
    return NextResponse.json({ ok: false, error: "invalid password" }, { status: 401 });
  }

  const session = await signSession();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, session, cookieOptions());
  return res;
}
