import assert from "node:assert/strict";
import { afterEach, before, test } from "node:test";
import { cleanup, render, screen } from "@testing-library/react";

import * as button from "@workspace/ui/components/button";
import { Feedback, FeedbackFaces, FeedbackTitle } from "./feedback";
import { Survey, SurveyStep } from "./survey";

// Lyra and Sera square their Button in its own classes and keep --radius.
let hostButtonIsSquare = false;
const { buttonVariants } = button;

before(async () => {
  // The repo has no types for bun:test, so its module mock is loaded by name.
  const { mock } = (await import(String("bun:test"))) as {
    mock: { module: (id: string, factory: () => unknown) => void };
  };
  mock.module("@workspace/ui/components/button", () => ({
    ...button,
    buttonVariants: (...args: Parameters<typeof buttonVariants>) =>
      hostButtonIsSquare
        ? `${buttonVariants(...args)} rounded-none`
        : buttonVariants(...args),
  }));
});

afterEach(() => {
  hostButtonIsSquare = false;
  cleanup();
});

function Widget() {
  return (
    <Feedback>
      <FeedbackTitle>How was this page?</FeedbackTitle>
      <FeedbackFaces />
    </Feedback>
  );
}

test("a host with a square Button gets a widget with no radius", () => {
  hostButtonIsSquare = true;
  render(<Widget />);
  const group = screen.getByRole("group", { name: "How was this page?" });
  assert.ok(group.className.split(" ").includes("[--radius:0px]"));
});

test("a host with a rounded Button keeps its own radius", () => {
  render(<Widget />);
  const group = screen.getByRole("group", { name: "How was this page?" });
  assert.ok(!group.className.includes("--radius"));
});

test("a host with a square Button gets a square survey card", () => {
  hostButtonIsSquare = true;
  const { container } = render(
    <Survey>
      <SurveyStep>
        <FeedbackTitle>How was setup?</FeedbackTitle>
        <FeedbackFaces />
      </SurveyStep>
    </Survey>,
  );
  const card = container.querySelector("[data-slot=survey]");
  assert.ok(card?.className.split(" ").includes("[--radius:0px]"));
});
