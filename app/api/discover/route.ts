import { NextRequest } from "next/server";
import { discoverProspects, type DiscoverProgress } from "@/lib/discover-prospects";

export const runtime = "nodejs";
export const maxDuration = 120;

function sse(event: DiscoverProgress): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const city: string | undefined = body?.city;
  const count: number = Math.min(Math.max(body?.count ?? 25, 5), 50);
  const industryFilter: string | undefined = body?.industry_filter;

  if (!city || typeof city !== "string" || city.trim().length === 0) {
    return new Response("city required", { status: 400 });
  }

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      const send = (e: DiscoverProgress) => controller.enqueue(encoder.encode(sse(e)));

      try {
        await discoverProspects(
          { city: city.trim(), count, industryFilter },
          (event) => send(event),
        );
        controller.close();
      } catch (err) {
        send({ type: "error", message: err instanceof Error ? err.message : "discovery failed" });
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
