import { expect, test } from "bun:test";
import { directory, entriesFor } from "./directory";

test("the homepage groups every component and block by situation", () => {
  expect(entriesFor("When something breaks").map((e) => e.name)).toEqual([
    "Feedback Form",
    "Toast Feedback",
    "Selection Feedback",
    "Floating feedback button",
    "Report a problem",
    "Error page",
  ]);
  expect(entriesFor("After something works")).toHaveLength(8);
  expect(entriesFor("When someone leaves").map((e) => e.href)).toEqual([
    "/components/patterns/cancel-flow-survey",
  ]);
  expect(directory).toHaveLength(15);
});

test("the homepage labels the four ready-made widgets and every former block as Patterns", () => {
  const kindOf = (name: string) => directory.find((e) => e.name === name)?.kind;
  expect(kindOf("Emoji Feedback")).toBe("Component");
  expect(kindOf("Survey")).toBe("Component");
  expect(kindOf("Feedback Form")).toBe("Pattern");
  expect(kindOf("Was this helpful?")).toBe("Pattern");
  expect(directory.filter((e) => e.kind === "Pattern")).toHaveLength(10);
});
