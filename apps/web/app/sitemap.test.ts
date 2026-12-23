import { expect, test } from "bun:test";
import robots from "./robots";
import sitemap from "./sitemap";

const paths = () => sitemap().map((entry) => new URL(entry.url).pathname);

test("the sitemap lists docs, patterns and design-system pages", () => {
  expect(paths()).toEqual(
    expect.arrayContaining([
      "/",
      "/components/emoji-feedback",
      "/components/patterns/cancel-flow-survey",
      "/design-system/typography",
      "/privacy",
    ]),
  );
});

test("the sitemap leaves out hosted, dev, frame and image routes", () => {
  const hidden = ["/dashboard", "/sign-in", "/widgets", "/spec", "/og"];
  for (const path of paths()) {
    expect(path).not.toMatch(/-frame|\/search/);
    expect(hidden).not.toContain(path);
  }
});

test("robots keeps crawlers out of the same routes but leaves /og fetchable", () => {
  const rules = robots().rules as { disallow: string[] };
  expect(rules.disallow).toEqual(
    expect.arrayContaining([
      "/dashboard",
      "/widget-frame",
      "/block-frame",
      "/spec",
    ]),
  );
  expect(rules.disallow).not.toContain("/og");
});
