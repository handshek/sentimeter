import { expect, test } from "bun:test";
import { directory, landingSections } from "./directory";

test("the landing page lists six components, then nine patterns three to a group", () => {
  const [components, patterns] = landingSections;
  expect(components!.entries!.map((e) => e.href)).toEqual([
    "/components/emoji-feedback",
    "/components/like-dislike",
    "/components/star-rating",
    "/components/nps",
    "/components/survey",
    "/components/feedback-form",
  ]);
  expect(patterns!.groups!.map((g) => g.title)).toEqual([
    "On an error",
    "After a task",
    "Always there",
  ]);
  expect(
    patterns!.groups!.flatMap((g) => g.entries.map((e) => e.name)),
  ).toEqual([
    "Error page",
    "Toast Feedback",
    "Report a problem",
    "Was this helpful?",
    "After-task rating",
    "Cancel-flow survey",
    "Floating feedback button",
    "Selection Feedback",
    "Response Feedback",
  ]);
  expect(directory).toHaveLength(15);
});

test("the directory labels the four ready-made components and every former block as Patterns", () => {
  const kindOf = (name: string) => directory.find((e) => e.name === name)?.kind;
  expect(kindOf("Emoji Feedback")).toBe("Component");
  expect(kindOf("Survey")).toBe("Component");
  expect(kindOf("Feedback Form")).toBe("Pattern");
  expect(kindOf("Was this helpful?")).toBe("Pattern");
  expect(directory.filter((e) => e.kind === "Pattern")).toHaveLength(10);
});
