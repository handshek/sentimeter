import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import {
  reportProblem,
  ToastFeedback,
  type ToastFeedbackSubmission,
} from "./toast-feedback";

beforeEach(() => window.sessionStorage.clear());
afterEach(cleanup);

test("a reported problem offers the toast once, with Bug picked and the error attached", async () => {
  const sent: ToastFeedbackSubmission[] = [];
  render(<ToastFeedback onSubmit={(feedback) => void sent.push(feedback)} />);
  assert.equal(screen.queryByText("Something not working?"), null);
  act(() => reportProblem(new TypeError("Failed to fetch")));
  fireEvent.click(screen.getByRole("button", { name: "Tell us" }));
  const note = screen.getByRole("textbox", { name: "Note" });
  assert.equal(document.activeElement, note);
  assert.equal(
    (screen.getByRole("radio", { name: "Bug" }) as HTMLInputElement).checked,
    true,
  );
  fireEvent.change(note, { target: { value: "Save spun forever" } });
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: /^Send/ })),
  );
  assert.equal(sent[0]?.value, "bug");
  assert.equal(sent[0]?.note, "Save spun forever");
  assert.deepEqual(sent[0]?.error, {
    name: "TypeError",
    message: "Failed to fetch",
  });

  fireEvent.click(screen.getByRole("button", { name: "Close feedback" }));
  act(() => reportProblem(new Error("again")));
  assert.equal(
    screen.queryByText("Something not working?"),
    null,
    "at most once per session",
  );
});

test("three clicks on something inert offer the toast; a button does not", () => {
  render(
    <>
      <div>Static text</div>
      <button type="button">Real button</button>
      <ToastFeedback />
    </>,
  );
  const button = screen.getByRole("button", { name: "Real button" });
  for (let i = 0; i < 4; i += 1) fireEvent.click(button);
  assert.equal(screen.queryByText("Something not working?"), null);
  const inert = screen.getByText("Static text");
  for (let i = 0; i < 3; i += 1) fireEvent.click(inert);
  assert.ok(screen.getByText("Something not working?"));
});

test("Escape dismisses the toast and focus returns where it was", () => {
  render(
    <>
      <button type="button">Save</button>
      <ToastFeedback />
    </>,
  );
  const save = screen.getByRole("button", { name: "Save" });
  save.focus();
  act(() => reportProblem());
  fireEvent.click(screen.getByRole("button", { name: "Tell us" }));
  fireEvent.keyDown(document, { key: "Escape" });
  assert.equal(screen.queryByRole("textbox"), null);
  assert.equal(document.activeElement, save);
});

test("the toast sits after the page in the DOM, so forward Tab reaches it", () => {
  render(
    <>
      <ToastFeedback />
      <main>
        <button type="button">Save</button>
      </main>
    </>,
  );
  act(() => reportProblem());
  const save = screen.getByRole("button", { name: "Save" });
  const tellUs = screen.getByRole("button", { name: "Tell us" });
  assert.ok(
    save.compareDocumentPosition(tellUs) & Node.DOCUMENT_POSITION_FOLLOWING,
  );
});
