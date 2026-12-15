import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import {
  ResponseFeedback,
  type ResponseFeedbackSubmission,
} from "./response-feedback";

afterEach(cleanup);

test("thumbs up sends at once with the answer's id", async () => {
  const sent: ResponseFeedbackSubmission[] = [];
  render(
    <ResponseFeedback
      responseId="msg_42"
      onSubmit={(feedback) => void sent.push(feedback)}
    />,
  );
  await act(async () =>
    fireEvent.click(screen.getByRole("radio", { name: "Yes" })),
  );
  assert.deepEqual(sent, [
    { helpful: true, reasons: [], note: "", responseId: "msg_42" },
  ]);
  assert.ok(screen.getByText("Thanks for the feedback"));
});

test("thumbs down asks why and sends the vote with its reasons", async () => {
  const sent: ResponseFeedbackSubmission[] = [];
  render(
    <ResponseFeedback onSubmit={(feedback) => void sent.push(feedback)} />,
  );
  await act(async () =>
    fireEvent.click(screen.getByRole("radio", { name: "No" })),
  );
  assert.equal(sent.length, 0, "nothing is saved until the reasons are sent");
  const first = screen.getByRole("checkbox", { name: "Not accurate" });
  assert.equal(document.activeElement, first);
  assert.equal(
    screen.getByRole("button", { name: /^Send/ }).hasAttribute("disabled"),
    true,
  );
  fireEvent.click(screen.getByRole("checkbox", { name: "Too long" }));
  fireEvent.click(first);
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "Cited a removed API" },
  });
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: /^Send/ })),
  );
  assert.deepEqual(sent, [
    {
      helpful: false,
      reasons: ["Too long", "Not accurate"],
      note: "Cited a removed API",
    },
  ]);
});

test("Cancel goes back to the thumbs with focus on thumbs down", async () => {
  render(<ResponseFeedback />);
  await act(async () =>
    fireEvent.click(screen.getByRole("radio", { name: "No" })),
  );
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  const no = screen.getByRole("radio", { name: "No" }) as HTMLInputElement;
  assert.equal(no.checked, false);
  assert.equal(document.activeElement, no);
  assert.equal(screen.queryByRole("checkbox"), null);
});

test("Cancel is locked while the reasons are sending", async () => {
  render(<ResponseFeedback onSubmit={() => new Promise(() => {})} />);
  await act(async () =>
    fireEvent.click(screen.getByRole("radio", { name: "No" })),
  );
  fireEvent.click(screen.getByRole("checkbox", { name: "Too long" }));
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: /^Send/ })),
  );
  assert.equal(
    (screen.getByRole("button", { name: "Cancel" }) as HTMLButtonElement)
      .disabled,
    true,
  );
});

test("the thumbs say that Enter sends an arrowed pick", () => {
  render(<ResponseFeedback />);
  const hint = screen.getByRole("radiogroup").getAttribute("aria-describedby");
  assert.ok(hint);
  assert.match(
    document.getElementById(hint)?.textContent ?? "",
    /arrow keys.*Enter/,
  );
});
