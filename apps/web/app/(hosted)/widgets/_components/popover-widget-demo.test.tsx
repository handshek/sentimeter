import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  PopoverWidgetDemo,
  type WidgetCommon,
} from "./widgets-playground-client";

afterEach(cleanup);

const common: WidgetCommon = {
  location: "/widgets",
  disabled: false,
  thankYouMessage: "Thanks!",
  doneDurationMs: 30,
  submitLabel: "Submit",
  submit: async () => {},
  submitMode: "mock",
  title: "Rate your experience",
  description: "Tell us how it went.",
  followUp: "always",
  size: "default",
};

function openPopover() {
  fireEvent.click(
    screen.getByRole("button", { name: "Open feedback popover" }),
  );
}

function pickAndSend() {
  fireEvent.click(screen.getByRole("radio", { name: "Good" }));
  fireEvent.click(screen.getByRole("button", { name: /^Send/ }));
}

function dismissPopover() {
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
}

test("popover closes after the thank-you and reopens with a fresh widget", async () => {
  render(<PopoverWidgetDemo common={common} />);
  openPopover();
  pickAndSend();
  await screen.findByText("Thanks!");

  await new Promise((resolve) => setTimeout(resolve, 80));
  expect(screen.queryByText("Thanks!")).toBeNull();

  openPopover();
  expect(
    (screen.getByRole("radio", { name: "Good" }) as HTMLInputElement).checked,
  ).toBe(false);
});

test("Escape closes the popover", () => {
  render(<PopoverWidgetDemo common={common} />);
  openPopover();
  dismissPopover();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(
    screen
      .getByRole("button", { name: "Open feedback popover" })
      .getAttribute("aria-expanded"),
  ).toBe("false");
});

test("a submission that finishes after dismissal does not close a reopened popover", async () => {
  let finishFirst = () => {};
  const submit = () =>
    new Promise<void>((resolve) => {
      finishFirst = resolve;
    });
  render(<PopoverWidgetDemo common={{ ...common, submit }} />);
  openPopover();
  pickAndSend();
  dismissPopover();

  openPopover();
  finishFirst();
  await new Promise((resolve) => setTimeout(resolve, 80));
  expect(screen.getByRole("dialog")).toBeTruthy();
});

test("Follow-up never sends a pick at once, with no Send", async () => {
  render(<PopoverWidgetDemo common={{ ...common, followUp: "never" }} />);
  openPopover();
  fireEvent.click(screen.getByRole("radio", { name: "Good" }));
  expect(screen.queryByRole("button", { name: /^Send/ })).toBeNull();
  await screen.findByText("Thanks!");
});

test("Follow-up negative asks for a note only after a low pick", () => {
  render(<PopoverWidgetDemo common={{ ...common, followUp: "negative" }} />);
  openPopover();
  fireEvent.click(screen.getByRole("radio", { name: "Great" }));
  expect(screen.queryByRole("textbox")).toBeNull();
  fireEvent.click(screen.getByRole("radio", { name: "Awful" }));
  expect(screen.getByRole("textbox")).toBeTruthy();
});
