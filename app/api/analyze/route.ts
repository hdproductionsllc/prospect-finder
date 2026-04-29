import { NextRequest } from "next/server";
import { fetchJina } from "@/lib/fetch-jina";
import { extractTeamUrl, extractCopyrightYear } from "@/lib/extract-team";
import { extractImages, extractCompanyName, extractDescription } from "@/lib/extract-images";
import { scoreBusiness } from "@/lib/score-business";
import { scoreVisual } from "@/lib/score-visual";
import { buildContactTarget } from "@/lib/contact-target";
import { generateAllVariants } from "@/lib/build-variants";
import { fetchImagesParallel } from "@/lib/fetch-image-base64";
import type { AnalyzeResult } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

interface ProgressEvent {
  type: "step" | "result" | "error";
  step?: number;
  label?: string;
  status?: "running" | "done" | "failed";
  data?: AnalyzeResult;
  message?: string;
}

function sse(event: ProgressEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const url: string | undefined = body?.url;
  if (!url || !url.startsWith("http")) {
    return new Response("invalid url", { status: 400 });
  }

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      const send = (e: ProgressEvent) => controller.enqueue(encoder.encode(sse(e)));

      try {
        send({ type: "step", step: 1, label: "Fetching homepage", status: "running" });
        const home = await fetchJina(url);
        if (!home.ok) {
          send({ type: "step", step: 1, label: "Fetching homepage", status: "failed" });
          send({ type: "error", message: `Could not fetch homepage: ${home.error}. Site may block crawlers.` });
          controller.close();
          return;
        }
        send({ type: "step", step: 1, label: "Fetching homepage", status: "done" });

        send({ type: "step", step: 2, label: "Extracting company info", status: "running" });
        const companyName = extractCompanyName(home.markdown, url);
        const description = extractDescription(home.markdown);
        const copyrightYear = extractCopyrightYear(home.markdown);
        const teamUrl = extractTeamUrl(home.markdown, url);
        send({ type: "step", step: 2, label: "Extracting company info", status: "done" });

        send({ type: "step", step: 3, label: "Fetching team page", status: "running" });
        let teamMarkdown = "";
        let resolvedTeamUrl: string | null = teamUrl;
        if (teamUrl) {
          const team = await fetchJina(teamUrl);
          if (team.ok) {
            teamMarkdown = team.markdown;
          } else {
            resolvedTeamUrl = null;
          }
        }
        send({
          type: "step",
          step: 3,
          label: teamMarkdown ? "Fetching team page" : "No team page found, using homepage",
          status: "done",
        });

        send({ type: "step", step: 4, label: "Scoring business fit", status: "running" });
        const business = await scoreBusiness({
          companyName,
          homepageMarkdown: home.markdown,
          teamMarkdown: teamMarkdown || home.markdown,
          copyrightYear,
        });
        send({ type: "step", step: 4, label: "Scoring business fit", status: "done" });

        send({ type: "step", step: 5, label: "Extracting headshot images", status: "running" });
        const sourceMarkdown = teamMarkdown || home.markdown;
        const sourceUrl = resolvedTeamUrl || url;
        const candidateImages = extractImages(sourceMarkdown, sourceUrl, 6);
        send({ type: "step", step: 5, label: `Found ${candidateImages.length} headshot candidates`, status: "done" });

        send({ type: "step", step: 6, label: "Downloading images", status: "running" });
        const imageData = await fetchImagesParallel(candidateImages.map((c) => c.url));
        send({ type: "step", step: 6, label: `Downloaded ${imageData.length} images`, status: "done" });

        send({ type: "step", step: 7, label: "Scoring visual consistency", status: "running" });
        const visual = await scoreVisual(imageData);
        send({ type: "step", step: 7, label: "Scoring visual consistency", status: "done" });

        send({ type: "step", step: 8, label: "Building contact target", status: "running" });
        const contact = buildContactTarget({
          industry: business.signals?.industry || "",
          signals: business.signals,
          companyName,
        });
        send({ type: "step", step: 8, label: "Building contact target", status: "done" });

        send({ type: "step", step: 9, label: "Drafting outreach variants", status: "running" });
        const variants = generateAllVariants({
          companyName,
          industry: business.signals?.industry || "",
          emailFinding: visual.email_finding,
        });
        send({ type: "step", step: 9, label: "Drafting outreach variants", status: "done" });

        const result: AnalyzeResult = {
          company: {
            name: companyName,
            description,
            url,
            team_url: resolvedTeamUrl,
            locations: [],
            copyright_year: copyrightYear,
          },
          business,
          visual,
          contact,
          variants,
        };

        send({ type: "result", data: result });
        controller.close();
      } catch (err) {
        const message = err instanceof Error ? err.message : "unknown error";
        send({ type: "error", message });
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
