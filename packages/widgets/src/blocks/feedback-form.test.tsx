import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import type { FeedbackSubmission } from "../feedback";
import { FeedbackForm } from "./feedback-form";

afterEach(cleanup);

test("Send waits for a kind and some text, then sends both", async () => {
  const sent: FeedbackSubmission[] = [];
  render(<FeedbackForm onSubmit={(feedback) => void sent.push(feedback)} />);
  const note = screen.getByRole("textbox", { name: "Note" });
  const send = screen.getByRole("button", { name: /^Send/ });
  fireEvent.change(note, { target: { value: "  Export never finishes  " } });
  assert.equal(send.hasAttribute("disabled"), true, "no kind picked yet");
  fireEvent.click(screen.getByRole("radio", { name: "Bug" }));
  assert.equal(
    note.getAttribute("placeholder"),
    "What happened, and what did you expect?",
  );
  await act(async () => fireEvent.click(send));
  assert.equal(sent[0]?.value, "bug");
  assert.equal(sent[0]?.label, "Bug");
  assert.equal(sent[0]?.note, "Export never finishes");
  assert.ok(screen.getByText("Got it. We read every message."));
});

test("a picked kind still needs text", () => {
  render(<FeedbackForm defaultKind="idea" />);
  assert.equal(
    screen.getByRole("button", { name: /^Send/ }).hasAttribute("disabled"),
    true,
  );
});

test("the close button calls onClose, but not while sending", async () => {
  let closed = 0;
  let finish = () => {};
  render(
    <FeedbackForm
      defaultKind="bug"
      onClose={() => (closed += 1)}
      onSubmit={() => new Promise<void>((resolve) => (finish = resolve))}
    />,
  );
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "It broke" },
  });
  fireEvent.click(screen.getByRole("button", { name: /^Send/ }));
  fireEvent.click(screen.getByRole("button", { name: "Close feedback" }));
  assert.equal(closed, 0);
  await act(async () => finish());
  fireEvent.click(screen.getByRole("button", { name: "Close feedback" }));
  assert.equal(closed, 1);
});
