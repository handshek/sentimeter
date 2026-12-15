import { expect, test } from "bun:test";
import { directory, landingSections } from "./directory";

test("the landing page lists nine patterns and six components, three to a group", () => {
  const [patterns, components] = landingSections;
  expect(patterns!.groups.map((g) => g.title)).toEqual([
    "When something breaks",
    "After something works",
    "In the moment",
  ]);
  expect(patterns!.groups.flatMap((g) => g.entries.map((e) => e.name))).toEqual(
    [
      "Floating feedback button",
      "Report a problem",
      "Error page",
      "Was this helpful?",
      "After-task rating",
      "Response Feedback",
      "Toast Feedback",
      "Selection Feedback",
      "Cancel-flow survey",
    ],
  );
  expect(components!.groups.map((g) => g.title)).toEqual([
    "Reactions",
    "Questions",
  ]);
  expect(
    components!.groups.flatMap((g) => g.entries.map((e) => e.href)),
  ).toEqual([
    "/components/emoji-feedback",
    "/components/like-dislike",
    "/components/star-rating",
    "/components/nps",
    "/components/survey",
    "/components/feedback-form",
  ]);
  expect(directory).toHaveLength(15);
});

test("the directory labels the four ready-made widgets and every former block as Patterns", () => {
  const kindOf = (name: string) => directory.find((e) => e.name === name)?.kind;
  expect(kindOf("Emoji Feedback")).toBe("Component");
  expect(kindOf("Survey")).toBe("Component");
  expect(kindOf("Feedback Form")).toBe("Pattern");
  expect(kindOf("Was this helpful?")).toBe("Pattern");
  expect(directory.filter((e) => e.kind === "Pattern")).toHaveLength(10);
});
