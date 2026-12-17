import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { FeedbackForm, type FeedbackFormSubmission } from "./feedback-form";

afterEach(cleanup);

test("Bug starts picked, and Send waits for text, then sends both", async () => {
  const sent: FeedbackFormSubmission[] = [];
  render(<FeedbackForm onSubmit={(feedback) => void sent.push(feedback)} />);
  const note = screen.getByRole("textbox", { name: "Note" });
  const send = screen.getByRole("button", { name: /^Send/ });
  assert.equal(
    (screen.getByRole("radio", { name: "Bug" }) as HTMLInputElement).checked,
    true,
    "Bug is picked when the form opens",
  );
  assert.equal(send.hasAttribute("disabled"), true, "no text yet");
  fireEvent.change(note, { target: { value: "  Export never finishes  " } });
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
  fireEvent.change(screen.getByRole("textbox", { name: "Note" }), {
    target: { value: "It broke" },
  });
  fireEvent.click(screen.getByRole("button", { name: /^Send/ }));
  fireEvent.click(screen.getByRole("button", { name: "Close feedback" }));
  assert.equal(closed, 0);
  await act(async () => finish());
  fireEvent.click(screen.getByRole("button", { name: "Close feedback" }));
  assert.equal(closed, 1);
});

test("name and email are optional, and Send carries them trimmed", async () => {
  const sent: FeedbackFormSubmission[] = [];
  render(
    <FeedbackForm
      defaultKind="idea"
      onSubmit={(feedback) => void sent.push(feedback)}
    />,
  );
  fireEvent.change(screen.getByRole("textbox", { name: "Note" }), {
    target: { value: "Pin reports" },
  });
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: /^Send/ })),
  );
  assert.equal(sent[0]?.name, "");
  assert.equal(sent[0]?.email, "");
  cleanup();

  render(
    <FeedbackForm
      defaultKind="idea"
      onSubmit={(feedback) => void sent.push(feedback)}
    />,
  );
  fireEvent.change(screen.getByRole("textbox", { name: "Note" }), {
    target: { value: "Pin reports" },
  });
  fireEvent.change(screen.getByLabelText(/^Name/), {
    target: { value: " Priya " },
  });
  fireEvent.change(screen.getByLabelText(/^Email/), {
    target: { value: "priya@northwind.dev " },
  });
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: /^Send/ })),
  );
  assert.equal(sent[1]?.name, "Priya");
  assert.equal(sent[1]?.email, "priya@northwind.dev");
});

test("a known user replaces the fields and is sent instead", async () => {
  const sent: FeedbackFormSubmission[] = [];
  render(
    <FeedbackForm
      defaultKind="bug"
      user={{ name: "Priya Raman", email: "priya@northwind.dev" }}
      onSubmit={(feedback) => void sent.push(feedback)}
    />,
  );
  assert.equal(screen.queryByLabelText(/^Email/), null);
  assert.ok(screen.getByText("Sending as Priya Raman"));
  fireEvent.change(screen.getByRole("textbox", { name: "Note" }), {
    target: { value: "It broke" },
  });
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: /^Send/ })),
  );
  assert.equal(sent[0]?.name, "Priya Raman");
  assert.equal(sent[0]?.email, "priya@northwind.dev");
});

test("contact={false} leaves out Name and Email", () => {
  render(<FeedbackForm contact={false} />);
  assert.equal(screen.queryByLabelText(/^Name/), null);
  assert.equal(screen.queryByLabelText(/^Email/), null);
});

test("Cancel clears the draft back to Bug and calls onClose", () => {
  let closed = 0;
  render(<FeedbackForm onClose={() => (closed += 1)} />);
  fireEvent.click(screen.getByRole("radio", { name: "Idea" }));
  const note = screen.getByRole("textbox", {
    name: "Note",
  }) as HTMLTextAreaElement;
  fireEvent.change(note, { target: { value: "Pin reports" } });
  const email = screen.getByLabelText(/^Email/) as HTMLInputElement;
  fireEvent.change(email, { target: { value: "priya@northwind.dev" } });
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  assert.equal(
    (screen.getByRole("radio", { name: "Bug" }) as HTMLInputElement).checked,
    true,
  );
  assert.equal(note.value, "");
  assert.equal(email.value, "");
  assert.equal(closed, 1);
});
