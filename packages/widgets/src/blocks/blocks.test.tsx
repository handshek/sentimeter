import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { FeedbackSubmission } from "../feedback";
import { FloatingFeedback } from "./floating-feedback";
import { ReportProblem } from "./report-problem";
import ErrorPage from "./error-feedback";
import { WasThisHelpful } from "./was-this-helpful";
import { AfterTaskRating } from "./after-task-rating";
import { CancelFlowSurvey } from "./cancel-flow-survey";

afterEach(cleanup);

function type(text: string) {
  fireEvent.change(screen.getByRole("textbox"), { target: { value: text } });
}

async function click(name: string | RegExp) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
}

test("floating pill sends an idea as neutral, like the feedback form", async () => {
  const reports: FeedbackSubmission[] = [];
  render(<FloatingFeedback onSubmit={(report) => void reports.push(report)} />);
  fireEvent.click(screen.getByRole("button", { name: "Feedback" }));
  fireEvent.click(screen.getByRole("radio", { name: "Idea" }));
  type("Add dark mode");
  await click(/Send/);
  await screen.findByText("Got it. Thanks for telling us.");
  assert.deepEqual(
    reports.map(({ value, tone }) => ({ value, tone })),
    [{ value: "idea", tone: "neutral" }],
  );
});

test("floating pill sends the kind, note and page, then closes and returns focus", async () => {
  const reports: (FeedbackSubmission & { page: string })[] = [];
  render(<FloatingFeedback onSubmit={(report) => void reports.push(report)} />);
  const pill = screen.getByRole("button", { name: "Feedback" });
  fireEvent.click(pill);
  fireEvent.click(screen.getByRole("radio", { name: "Bug" }));
  assert.equal(
    screen.getByRole("textbox").getAttribute("placeholder"),
    "What happened? What did you expect?",
  );
  assert.equal(
    (screen.getByRole("button", { name: /Send/ }) as HTMLButtonElement)
      .disabled,
    true,
    "a report needs words",
  );
  type("Save does nothing");
  await click(/Send/);
  await screen.findByText("Got it. Thanks for telling us.");
  assert.deepEqual(
    reports.map(({ value, note, page }) => ({ value, note, page })),
    [{ value: "bug", note: "Save does nothing", page: location.pathname }],
  );
  await waitFor(
    () => assert.equal(pill.getAttribute("aria-expanded"), "false"),
    { timeout: 3000 },
  );
  assert.equal(document.activeElement, pill);
});

test("report a problem asks in a dialog with each kind's own prompt", async () => {
  const reports: (FeedbackSubmission & { page: string })[] = [];
  render(<ReportProblem onSubmit={(report) => void reports.push(report)} />);
  fireEvent.click(screen.getByRole("button", { name: "Report a problem" }));
  assert.ok(screen.getByRole("dialog", { name: "Report a problem" }));
  fireEvent.click(screen.getByRole("radio", { name: "Confusing" }));
  assert.equal(
    screen.getByRole("textbox").getAttribute("placeholder"),
    "What was unclear?",
  );
  type("Where is export?");
  await click(/Send/);
  await screen.findByText("Got it. Sorry about that.");
  assert.equal(reports[0]?.value, "confusing");
  assert.equal(reports[0]?.note, "Where is export?");
});

test("Cancel closes the report dialog before any pick", () => {
  render(<ReportProblem />);
  fireEvent.click(screen.getByRole("button", { name: "Report a problem" }));
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  assert.equal(screen.queryByRole("dialog"), null);
});

test("error page retries, and its report carries the digest but not the message", async () => {
  let resets = 0;
  const logged: unknown[] = [];
  const info = console.info;
  console.info = (...args: unknown[]) => void logged.push(...args);
  try {
    render(
      <ErrorPage
        error={Object.assign(new Error("secret detail"), { digest: "d1" })}
        reset={() => resets++}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    assert.equal(resets, 1);
    type("Exporting invoices");
    await click(/Send/);
    await screen.findByText("Thanks. We’ll look into it.");
  } finally {
    console.info = info;
  }
  const report = logged.find(
    (entry): entry is FeedbackSubmission & { digest?: string } =>
      typeof entry === "object" && entry !== null && "note" in entry,
  );
  assert.equal(report?.note, "Exporting invoices");
  assert.equal(report?.digest, "d1");
  assert.equal(JSON.stringify(report).includes("secret detail"), false);
  assert.equal(screen.queryByText(/secret detail/), null);
});

test("error page takes focus on its heading and leaves the main landmark to the layout", () => {
  render(<ErrorPage error={new Error("boom")} reset={() => {}} />);
  assert.equal(
    document.activeElement,
    screen.getByRole("heading", { name: "Something broke on our side." }),
  );
  assert.equal(screen.queryByRole("main"), null);
});

test("cancel flow sends the reason and note, then runs the host cancellation", async () => {
  const calls: string[] = [];
  render(
    <CancelFlowSurvey
      onSubmit={(feedback) =>
        void calls.push(`sent:${feedback.value}:${feedback.note}`)
      }
      cancelPlan={() => void calls.push("cancelled")}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Cancel plan" }));
  fireEvent.click(screen.getByRole("radio", { name: "Too expensive" }));
  assert.equal(
    screen.getByRole("textbox").getAttribute("placeholder"),
    "What would make it worth the price?",
  );
  type("Half the price");
  await click(/^Cancel plan/);
  await screen.findByText("Your plan is cancelled. Thanks for telling us.");
  assert.deepEqual(calls, ["sent:too-expensive:Half the price", "cancelled"]);
});

test("a cancel-flow retry cancels again without saving the reason twice", async () => {
  const calls: string[] = [];
  let failures = 1;
  render(
    <CancelFlowSurvey
      onSubmit={(feedback) => void calls.push(`sent:${feedback.value}`)}
      cancelPlan={() => {
        if (failures-- > 0) {
          calls.push("cancel failed");
          throw new Error("Billing is down");
        }
        calls.push("cancelled");
      }}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Cancel plan" }));
  fireEvent.click(screen.getByRole("radio", { name: "Too expensive" }));
  await click(/^Cancel plan/);
  await screen.findByText("Couldn’t cancel your plan.");
  await click(/^Cancel plan/);
  await screen.findByText("Your plan is cancelled. Thanks for telling us.");
  assert.deepEqual(calls, ["sent:too-expensive", "cancel failed", "cancelled"]);
});

test("Keep my plan closes the dialog before any pick, without cancelling", () => {
  let cancelled = 0;
  render(<CancelFlowSurvey cancelPlan={() => void cancelled++} />);
  fireEvent.click(screen.getByRole("button", { name: "Cancel plan" }));
  fireEvent.click(screen.getByRole("button", { name: "Keep my plan" }));
  assert.equal(screen.queryByRole("dialog"), null);
  assert.equal(cancelled, 0);
});

test("rating blocks render their placement copy", () => {
  render(
    <>
      <WasThisHelpful />
      <AfterTaskRating />
    </>,
  );
  assert.ok(screen.getByText("Was this helpful?"));
  assert.ok(screen.getByText("Order placed"));
  assert.ok(screen.getByText("How was checkout?"));
});

test("a running cancellation keeps the dialog open", async () => {
  render(<CancelFlowSurvey cancelPlan={() => new Promise(() => {})} />);
  const trigger = screen.getByRole("button", { name: "Cancel plan" });
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("radio", { name: "Too expensive" }));
  await click(/^Cancel plan/);
  fireEvent.keyDown(document.activeElement ?? document.body, {
    key: "Escape",
  });
  assert.equal(trigger.getAttribute("aria-expanded"), "true");
});

test("a draft survives the viewport crossing the phone breakpoint", () => {
  let matches = false;
  const listeners = new Set<() => void>();
  const original = window.matchMedia;
  window.matchMedia = ((query: string) => ({
    get matches() {
      return matches;
    },
    media: query,
    addEventListener: (_: string, listener: () => void) =>
      listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) =>
      listeners.delete(listener),
  })) as unknown as typeof window.matchMedia;
  try {
    render(<FloatingFeedback />);
    fireEvent.click(screen.getByRole("button", { name: "Feedback" }));
    fireEvent.click(screen.getByRole("radio", { name: "Bug" }));
    type("Half-written report");
    act(() => {
      matches = true;
      listeners.forEach((listener) => listener());
    });
    assert.equal(
      (screen.getByRole("textbox") as HTMLTextAreaElement).value,
      "Half-written report",
    );
  } finally {
    window.matchMedia = original;
  }
});

function deferred() {
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((_, fail) => (reject = fail));
  return { promise, reject };
}

test("a running report keeps the dialog open, and a failed one keeps its draft", async () => {
  const save = deferred();
  render(<ReportProblem onSubmit={() => save.promise} />);
  const trigger = screen.getByRole("button", { name: "Report a problem" });
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("radio", { name: "Broken" }));
  type("Export fails");
  await click(/Send/);
  assert.equal(
    (screen.getByRole("button", { name: "Cancel" }) as HTMLButtonElement)
      .disabled,
    true,
  );
  fireEvent.keyDown(document.activeElement ?? document.body, {
    key: "Escape",
  });
  assert.equal(trigger.getAttribute("aria-expanded"), "true");
  await act(async () => save.reject(new Error("Offline")));
  await screen.findByRole("alert");
  fireEvent.keyDown(document.activeElement ?? document.body, {
    key: "Escape",
  });
  assert.equal(trigger.getAttribute("aria-expanded"), "false");
  fireEvent.click(trigger);
  assert.equal(
    (screen.getByRole("textbox") as HTMLTextAreaElement).value,
    "Export fails",
  );
  assert.equal(
    (screen.getByRole("radio", { name: "Broken" }) as HTMLInputElement).checked,
    true,
  );
});

test("Cancel drops a failed report's draft", async () => {
  render(
    <ReportProblem
      onSubmit={() => {
        throw new Error("Offline");
      }}
    />,
  );
  const trigger = screen.getByRole("button", { name: "Report a problem" });
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("radio", { name: "Broken" }));
  type("Export fails");
  await click(/Send/);
  await screen.findByRole("alert");
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  fireEvent.click(trigger);
  assert.equal(
    (screen.getByRole("radio", { name: "Broken" }) as HTMLInputElement).checked,
    false,
  );
  assert.equal(screen.queryByRole("textbox"), null);
});

test("a running floating report keeps the popover open, and a failed one keeps its draft", async () => {
  const save = deferred();
  render(<FloatingFeedback onSubmit={() => save.promise} />);
  const pill = screen.getByRole("button", { name: "Feedback" });
  fireEvent.click(pill);
  fireEvent.click(screen.getByRole("radio", { name: "Bug" }));
  type("Save does nothing");
  await click(/Send/);
  fireEvent.keyDown(document.activeElement ?? document.body, {
    key: "Escape",
  });
  assert.equal(pill.getAttribute("aria-expanded"), "true");
  await act(async () => save.reject(new Error("Offline")));
  await screen.findByRole("alert");
  fireEvent.keyDown(document.activeElement ?? document.body, {
    key: "Escape",
  });
  assert.equal(pill.getAttribute("aria-expanded"), "false");
  fireEvent.click(pill);
  assert.equal(
    (screen.getByRole("textbox") as HTMLTextAreaElement).value,
    "Save does nothing",
  );
});

test("the floating popover is named and has a Cancel", () => {
  render(<FloatingFeedback />);
  const pill = screen.getByRole("button", { name: "Feedback" });
  fireEvent.click(pill);
  assert.ok(screen.getByRole("dialog", { name: "Send feedback" }));
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  assert.equal(pill.getAttribute("aria-expanded"), "false");
});

test("Tab wraps inside the floating popover", () => {
  render(<FloatingFeedback />);
  fireEvent.click(screen.getByRole("button", { name: "Feedback" }));
  fireEvent.click(screen.getByRole("radio", { name: "Bug" }));
  type("Save does nothing");
  const bug = screen.getByRole("radio", { name: "Bug" });
  const send = screen.getByRole("button", { name: /Send/ });
  send.focus();
  fireEvent.keyDown(send, { key: "Tab" });
  assert.equal(document.activeElement, bug);
  fireEvent.keyDown(bug, { key: "Tab", shiftKey: true });
  assert.equal(document.activeElement, send);
});
