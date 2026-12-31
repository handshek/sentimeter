import { afterEach, expect, test } from "bun:test";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { getWidgetDoc } from "@/lib/widget-catalog";
import { ToastStage } from "./toast-stage";
import { WidgetDemo } from "./widget-demo";

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

const emoji = getWidgetDoc("emoji-feedback")!;

async function payloadDisclosure() {
  return (await screen.findByText("View payload")).closest("details")!;
}

test("the failure demo shows the exact successful retry payload and resets when its example changes", async () => {
  const view = render(
    <WidgetDemo widget={emoji} exampleId="error" framed={false} />,
  );
  fireEvent.click(screen.getByRole("radio", { name: "Bad" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Note" }), {
    target: { value: "  The search failed.  " },
  });
  const send = screen.getByRole("button", { name: /^Send/ });
  fireEvent.click(send);
  expect(screen.queryByText("View payload")).toBeNull();
  await screen.findByText(/Couldn’t reach the server/);
  expect(screen.queryByText("View payload")).toBeNull();

  fireEvent.click(send);
  const disclosure = await payloadDisclosure();
  expect(disclosure.open).toBe(false);
  const choice = { value: 2, label: "Bad", tone: "negative" };
  expect(JSON.parse(disclosure.querySelector("code")!.textContent!)).toEqual({
    ...choice,
    note: "The search failed.",
    choices: [choice],
  });

  view.rerender(
    <WidgetDemo widget={emoji} exampleId="negative" framed={false} />,
  );
  expect(screen.queryByText("View payload")).toBeNull();
  expect(screen.queryByRole("radio", { checked: true })).toBeNull();
});

test("resetting during a send discards its payload and restores preview focus", async () => {
  const view = render(<WidgetDemo widget={emoji} framed={false} />);
  fireEvent.click(screen.getByRole("radio", { name: "Bad" }));
  const send = screen.getByRole("button", { name: /^Send/ });
  fireEvent.click(send);
  expect(send.getAttribute("aria-disabled")).toBe("true");

  view.rerender(<WidgetDemo widget={emoji} framed={false} reset={1} />);
  expect(document.activeElement).toBe(
    screen.getByRole("radio", { name: "Awful" }),
  );
  await act(() => Bun.sleep(750));
  expect(screen.queryByText("View payload")).toBeNull();
});

test("the survey disclosure preserves ordered answers, multiple choices, and skipped steps", async () => {
  render(<WidgetDemo widget={getWidgetDoc("survey")!} framed={false} />);
  fireEvent.click(screen.getByRole("button", { name: "Start" }));
  fireEvent.click(screen.getByRole("radio", { name: "Great" }));
  fireEvent.click(screen.getByRole("button", { name: /^Next/ }));
  fireEvent.click(screen.getByRole("radio", { name: "8" }));
  fireEvent.click(screen.getByRole("button", { name: /^Next/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Reports" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Dashboard" }));
  fireEvent.click(screen.getByRole("button", { name: /^Next/ }));
  fireEvent.click(screen.getByRole("button", { name: /^Finish/ }));

  const disclosure = await payloadDisclosure();
  const answers = JSON.parse(disclosure.querySelector("code")!.textContent!);
  expect(
    answers.map((answer: { value: unknown } | null) => answer?.value ?? null),
  ).toEqual([5, 8, "reports", null]);
  expect(
    answers[2].choices.map((choice: { value: unknown }) => choice.value),
  ).toEqual(["reports", "dashboard"]);
});

test("the toast frame displays its submitted note and reported error locally", async () => {
  render(<ToastStage options={{ scene: "fetch" }} />);
  fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
  fireEvent.click(screen.getByRole("button", { name: "Tell us" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Note" }), {
    target: { value: "The settings did not save." },
  });
  fireEvent.click(screen.getByRole("button", { name: /^Send/ }));

  const disclosure = await payloadDisclosure();
  expect(
    JSON.parse(disclosure.querySelector("code")!.textContent!),
  ).toMatchObject({
    value: "bug",
    note: "The settings did not save.",
    error: { name: "Error", message: "Save failed: 500" },
  });
});

test("a standalone rating form exposes the submitted fields as strings", () => {
  render(<WidgetDemo widget={emoji} exampleId="form" framed={false} />);
  fireEvent.click(screen.getByRole("radio", { name: "Great" }));
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "I finished the project." },
  });
  fireEvent.click(screen.getByRole("button", { name: "Cancel subscription" }));
  const disclosure = screen.getByText("View payload").closest("details")!;
  expect(JSON.parse(disclosure.querySelector("code")!.textContent!)).toEqual({
    experience: "5",
    reason: "I finished the project.",
  });
});
