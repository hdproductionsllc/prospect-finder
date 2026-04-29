function b64url(data: ArrayBuffer | Uint8Array): string {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return b64url(sig);
}

export const COOKIE_NAME = "hdp_auth";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

export async function signSession(): Promise<string> {
  const secret = process.env.COOKIE_SECRET;
  if (!secret) throw new Error("COOKIE_SECRET not set");
  const issuedAt = Date.now().toString();
  const sig = await hmac(secret, issuedAt);
  return `${issuedAt}.${sig}`;
}

export async function verifySession(value: string | undefined): Promise<boolean> {
  if (!value) return false;
  const secret = process.env.COOKIE_SECRET;
  if (!secret) return false;
  const parts = value.split(".");
  if (parts.length !== 2) return false;
  const [issuedAt, sig] = parts;
  const expected = await hmac(secret, issuedAt);
  if (sig !== expected) return false;
  const ts = parseInt(issuedAt, 10);
  if (!Number.isFinite(ts)) return false;
  if (Date.now() - ts > COOKIE_MAX_AGE * 1000) return false;
  return true;
}

export function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  };
}
