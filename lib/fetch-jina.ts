interface JinaResult {
  ok: boolean;
  markdown: string;
  error?: string;
  status?: number;
}

const JINA_BASE = "https://r.jina.ai/";
const TIMEOUT_MS = 30_000;

export async function fetchJina(url: string, retries = 2): Promise<JinaResult> {
  const headers: Record<string, string> = {
    Accept: "text/markdown",
    "X-Return-Format": "markdown",
  };
  if (process.env.JINA_API_KEY) {
    headers.Authorization = `Bearer ${process.env.JINA_API_KEY}`;
  }

  let lastError: string | undefined;
  let lastStatus: number | undefined;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(`${JINA_BASE}${url}`, {
        headers,
        signal: controller.signal,
      });
      clearTimeout(timer);
      lastStatus = response.status;

      if (response.status === 429) {
        const wait = 1000 * Math.pow(2, attempt);
        await new Promise((r) => setTimeout(r, wait));
        lastError = "rate_limited";
        continue;
      }

      if (!response.ok) {
        return { ok: false, markdown: "", status: response.status, error: `http_${response.status}` };
      }

      const markdown = await response.text();
      if (!markdown || markdown.length < 50) {
        return { ok: false, markdown: "", error: "empty_response" };
      }
      return { ok: true, markdown };
    } catch (err) {
      clearTimeout(timer);
      lastError = err instanceof Error ? err.message : "fetch_failed";
    }
  }

  return { ok: false, markdown: "", status: lastStatus, error: lastError ?? "unknown" };
}
