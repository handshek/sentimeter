import { expect, test } from "bun:test";
import { ogCardText, ogImageUrl, socialMetadata } from "./og";

test("the image URL carries the card text and decodes back to it", () => {
  const url = new URL(
    ogImageUrl({ title: "Emoji Feedback", description: "Faces & a note" }),
    "https://example.com",
  );
  expect(url.pathname).toBe("/og");
  expect(url.searchParams.get("title")).toBe("Emoji Feedback");
  expect(url.searchParams.get("description")).toBe("Faces & a note");
});

test("missing params fall back to the site line", () => {
  expect(ogCardText({})).toEqual({
    title: "Feedback components for your shadcn app",
    description: "So users can tell you the moment something goes wrong.",
  });
});

test("a very long title is cut at a word with an ellipsis", () => {
  const { title } = ogCardText({ title: "word ".repeat(100) });
  expect(title.length).toBeLessThanOrEqual(90);
  expect(title.endsWith("word…")).toBe(true);
});

test("a cut never leaves punctuation before the ellipsis", () => {
  const { description } = ogCardText({
    description: `${"x".repeat(100)}. ${"y".repeat(40)}`,
  });
  expect(description).toBe(`${"x".repeat(100)}…`);
});

test("stray whitespace is collapsed", () => {
  expect(ogCardText({ title: "  A \n\n  b  " }).title).toBe("A b");
});

test("page metadata points Open Graph and Twitter at the same card", () => {
  const meta = socialMetadata({
    title: "Survey · Sentimeter",
    description: "A multi-step card.",
    path: "/components/survey",
    card: { title: "Survey", description: "A multi-step card." },
  });
  const og = meta.openGraph as {
    url: string;
    siteName: string;
    images: { url: string; width: number; height: number }[];
  };
  const twitter = meta.twitter as { card: string; images: string[] };
  expect(og.url).toBe("/components/survey");
  expect(og.siteName).toBe("Sentimeter");
  expect(og.images[0]!.url).toBe(
    "/og?title=Survey&description=A+multi-step+card.",
  );
  expect([og.images[0]!.width, og.images[0]!.height]).toEqual([1200, 630]);
  expect(twitter.card).toBe("summary_large_image");
  expect(twitter.images).toEqual([og.images[0]!.url]);
});
