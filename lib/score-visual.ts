import type Anthropic from "@anthropic-ai/sdk";
import { getAnthropic, extractJson } from "./anthropic-client";
import type { VisualScore } from "./types";

const SYSTEM_PROMPT = `You audit corporate team headshot consistency for a premium photography service.

You will receive several headshots from one company's team page. Score the SET, not individual photos.

Rubric (each 0-20, total 100):
- background: Are backgrounds consistent in tone, environment, complexity? Mismatched backgrounds suggest different sessions or DIY.
- lighting: Direction, softness, contrast, color temperature. Inconsistent lighting is the #1 tell of fragmented sessions.
- framing: Crop, angle, distance from camera, headroom. Pros are tight; amateurs vary.
- color: White balance and color grading. Are skin tones consistent? Is grading unified?
- resolution: Sharpness, image quality, output size. Mixed resolutions suggest different cameras or vintages.

Verdict by total score:
- 80-100: CONSISTENT
- 50-79: MIXED
- 0-49: FRAGMENTED
- If fewer than 4 images analyzable, return INSUFFICIENT_DATA with score 0

email_finding: ONE phrase under 18 words a salesperson can drop into an outreach email, naming the most specific observed problem. Examples:
- "the lighting jumps from natural window light to flat fluorescent across your leadership row"
- "your team headshots span at least three distinct shooting sessions, judging by background and resolution shifts"
- "the framing is tight and consistent on the partner row but loose and varied on the rest of the team"
Never say "your photos are bad". Be specific and observational.

Return ONLY a JSON object, no prose, no markdown fences. Schema:
{
  "overall_score": number,
  "scores": { "background": number, "lighting": number, "framing": number, "color": number, "resolution": number },
  "findings": [string],  // 2-4 specific observations
  "email_finding": string,
  "verdict": "CONSISTENT" | "MIXED" | "FRAGMENTED" | "INSUFFICIENT_DATA"
}

Never use em dashes anywhere.`;

interface ImageWithData {
  url: string;
  base64: string;
  mediaType: string;
}

export async function scoreVisual(images: ImageWithData[]): Promise<VisualScore> {
  if (images.length < 4) {
    return {
      overall_score: 0,
      scores: { background: 0, lighting: 0, framing: 0, color: 0, resolution: 0 },
      findings: [`Only ${images.length} headshot-shaped image(s) extracted. Manual review needed.`],
      email_finding: "",
      image_count: images.length,
      verdict: "INSUFFICIENT_DATA",
    };
  }

  const client = getAnthropic();

  const content: Anthropic.Messages.ContentBlockParam[] = images.map((img) => ({
    type: "image" as const,
    source: { type: "base64" as const, media_type: img.mediaType as "image/jpeg" | "image/png" | "image/gif" | "image/webp", data: img.base64 },
  }));
  content.push({ type: "text", text: `Analyze these ${images.length} headshots from one company. Score the set's consistency.` });

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1500,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content }],
  });

  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("No text response from visual scoring");
  }

  const parsed = extractJson<Omit<VisualScore, "image_count">>(textBlock.text);
  if (!parsed) {
    throw new Error("Failed to parse visual score JSON");
  }

  return { ...parsed, image_count: images.length };
}
