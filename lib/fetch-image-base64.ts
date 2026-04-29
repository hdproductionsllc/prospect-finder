interface ImageData {
  url: string;
  base64: string;
  mediaType: string;
}

const MAX_BYTES = 5 * 1024 * 1024;
const SUPPORTED = new Set(["image/jpeg", "image/png", "image/gif", "image/webp"]);

export async function fetchImageBase64(url: string): Promise<ImageData | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "Mozilla/5.0 HDP-ProspectFinder/1.0" },
    });
    clearTimeout(timer);
    if (!response.ok) return null;

    const ct = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!SUPPORTED.has(ct)) return null;

    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > MAX_BYTES) return null;

    const base64 = Buffer.from(buffer).toString("base64");
    return { url, base64, mediaType: ct };
  } catch {
    clearTimeout(timer);
    return null;
  }
}

export async function fetchImagesParallel(urls: string[]): Promise<ImageData[]> {
  const results = await Promise.all(urls.map(fetchImageBase64));
  return results.filter((r): r is ImageData => r !== null);
}
