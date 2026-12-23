import { expect, test } from "bun:test";
import registry from "registry/registry.json";

// shadcn search matches only an item's name, title and description, so a word
// people search for has to be in one of them.
test("the words people search for find the item that answers them", () => {
  const matches = (word: string) =>
    registry.items
      .filter((item) =>
        `${item.name} ${item.title} ${item.description}`
          .toLowerCase()
          .includes(word),
      )
      .map((item) => item.name);

  expect(matches("nps")).toContain("feedback");
  expect(matches("star rating")).toContain("feedback");
  expect(matches("csat")).toContain("after-task-rating");
  expect(matches("bug report")).toContain("feedback-form");
  expect(matches("questionnaire")).toContain("survey");
  expect(matches("chatbot")).toContain("response-feedback");
  expect(matches("churn")).toContain("cancel-flow-survey");
});
