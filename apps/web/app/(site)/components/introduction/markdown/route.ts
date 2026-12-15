import { getIntroductionMarkdown } from "@/lib/introduction";

export const dynamic = "force-static";

export function GET() {
  return new Response(getIntroductionMarkdown(), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
