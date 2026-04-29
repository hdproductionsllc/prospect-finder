import { promises as fs } from "fs";
import path from "path";
import { Redis } from "@upstash/redis";

interface SeenEntry {
  name: string;
  url: string;
  domain: string;
  first_seen: string;
}

interface SeenStore {
  entries: SeenEntry[];
}

const REDIS_KEY = "hdp:seen-prospects";
const DATA_DIR = path.join(process.cwd(), "data");
const SEEN_FILE = path.join(DATA_DIR, "seen-prospects.json");

function hasUpstashCreds(): boolean {
  return Boolean(
    (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL) &&
    (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN),
  );
}

let cachedRedis: Redis | null = null;
function getRedis(): Redis {
  if (cachedRedis) return cachedRedis;
  cachedRedis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL!,
    token: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN!,
  });
  return cachedRedis;
}

function normalizeDomain(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return url.toLowerCase().trim();
  }
}

// ----- Filesystem backend (local dev) -----

async function fsRead(): Promise<SeenStore> {
  try {
    const raw = await fs.readFile(SEEN_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.entries)) return parsed;
  } catch {
    // ignore
  }
  return { entries: [] };
}

async function fsWrite(store: SeenStore): Promise<void> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch {
    // ignore
  }
  await fs.writeFile(SEEN_FILE, JSON.stringify(store, null, 2), "utf8");
}

// ----- Redis backend (production) -----

async function redisRead(): Promise<SeenStore> {
  try {
    const data = await getRedis().get<SeenStore | string>(REDIS_KEY);
    if (!data) return { entries: [] };
    if (typeof data === "string") {
      const parsed = JSON.parse(data);
      if (parsed && Array.isArray(parsed.entries)) return parsed;
      return { entries: [] };
    }
    if (typeof data === "object" && Array.isArray((data as SeenStore).entries)) {
      return data as SeenStore;
    }
    return { entries: [] };
  } catch {
    return { entries: [] };
  }
}

async function redisWrite(store: SeenStore): Promise<void> {
  await getRedis().set(REDIS_KEY, store);
}

// ----- Dispatcher -----

async function readStore(): Promise<SeenStore> {
  return hasUpstashCreds() ? redisRead() : fsRead();
}
async function writeStore(store: SeenStore): Promise<void> {
  return hasUpstashCreds() ? redisWrite(store) : fsWrite(store);
}

// ----- Public API -----

export async function getSeenDomains(): Promise<Set<string>> {
  const store = await readStore();
  return new Set(store.entries.map((e) => e.domain));
}

export async function getSeenSummary(): Promise<{ count: number; companyNames: string[] }> {
  const store = await readStore();
  return {
    count: store.entries.length,
    companyNames: store.entries.map((e) => e.name),
  };
}

export async function getSeenEntries(): Promise<SeenEntry[]> {
  const store = await readStore();
  return store.entries;
}

export async function addSeenProspects(candidates: { name: string; url: string }[]): Promise<number> {
  if (candidates.length === 0) return 0;
  const store = await readStore();
  const existing = new Set(store.entries.map((e) => e.domain));
  const now = new Date().toISOString();
  let added = 0;

  for (const c of candidates) {
    if (!c.url || !c.name) continue;
    const domain = normalizeDomain(c.url);
    if (existing.has(domain)) continue;
    store.entries.push({ name: c.name, url: c.url, domain, first_seen: now });
    existing.add(domain);
    added++;
  }

  if (added > 0) await writeStore(store);
  return added;
}

export async function clearSeenProspects(): Promise<number> {
  const store = await readStore();
  const count = store.entries.length;
  await writeStore({ entries: [] });
  return count;
}

export function isSeenDomain(seen: Set<string>, url: string): boolean {
  return seen.has(normalizeDomain(url));
}
