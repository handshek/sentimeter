import { expect, test } from "bun:test";
import { GET } from "@/app/(site)/components/introduction/markdown/route";
import { getAgentIndex } from "./widget-markdown";

test("the Introduction route serves Markdown that explains components and patterns and links to Installation, and llms.txt lists it", async () => {
  const response = GET();
  expect(response.headers.get("Content-Type")).toContain("text/markdown");
  const markdown = await response.text();
  expect(markdown).toContain("# Introduction");
  expect(markdown).toContain("A component is one feedback control");
  expect(markdown).toContain("A pattern is a ready-made use");
  expect(markdown).toContain("/components/getting-started/markdown");
  expect(getAgentIndex({})).toContain("/components/introduction/markdown");
});
