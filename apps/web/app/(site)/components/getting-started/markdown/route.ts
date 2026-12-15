import { getGettingStartedMarkdown } from "@/lib/getting-started";

export const dynamic = "force-static";

export function GET() {
  return new Response(getGettingStartedMarkdown(), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
