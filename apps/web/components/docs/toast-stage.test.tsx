import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ToastStage } from "./toast-stage";

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

test("the toast frame offers the toast once per mount and again after a remount", async () => {
  sessionStorage.setItem("sentimeter:toast-feedback-shown", "1");
  const view = render(<ToastStage options={{}} />);
  const simulate = screen.getByRole("button", {
    name: "Simulate a failed request",
  });
  fireEvent.click(simulate);
  expect(await screen.findByText("Something not working?")).toBeTruthy();
  expect(sessionStorage.getItem("sentimeter:toast-feedback-shown")).toBe("1");

  fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
  fireEvent.click(simulate);
  expect(screen.queryByText("Something not working?")).toBeNull();

  view.unmount();
  render(<ToastStage options={{}} />);
  fireEvent.click(
    screen.getByRole("button", { name: "Simulate a failed request" }),
  );
  expect(await screen.findByText("Something not working?")).toBeTruthy();
});

test("the failed-fetch frame reports from its Save button with your own words", async () => {
  render(
    <ToastStage
      options={{ scene: "fetch", message: "Did something go wrong?" }}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
  expect(await screen.findByText("Did something go wrong?")).toBeTruthy();
});

test("dead clicks still offer the toast after another frame set the flag", async () => {
  render(<ToastStage options={{}} />);
  // Another preview on the page showed its toast after this frame loaded.
  sessionStorage.setItem("sentimeter:toast-feedback-shown", "1");
  const blank = screen.getByText("Settings");
  for (let press = 0; press < 3; press++) {
    fireEvent.mouseDown(blank);
    fireEvent.click(blank);
  }
  expect(await screen.findByText("Something not working?")).toBeTruthy();
});
