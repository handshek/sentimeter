import { expect, test } from "bun:test";
import { GET } from "./route";

test("search finds block pages", async () => {
  const response = await GET(
    new Request(
      "http://localhost/components/search?query=Report%20a%20problem",
    ),
  );
  const results = (await response.json()) as { url: string }[];
  expect(results.map((result) => result.url)).toContain(
    "/components/patterns/report-problem",
  );
});

test("search finds the Introduction page", async () => {
  const response = await GET(
    new Request(
      "http://localhost/components/search?query=components%20and%20patterns",
    ),
  );
  const results = (await response.json()) as { url: string }[];
  expect(results.map((result) => result.url)).toContain(
    "/components/introduction#components-and-patterns",
  );
});
