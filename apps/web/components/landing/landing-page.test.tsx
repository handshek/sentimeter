import { afterEach, expect, test } from "bun:test";
import { cleanup, render, screen, within } from "@testing-library/react";
import { HeroSection } from "./hero-section";
import { LandingDirectory } from "./landing-directory";

afterEach(cleanup);

test("the hero promises one thing and keeps the install command locked", () => {
  render(<HeroSection />);
  expect(
    screen.getByRole("heading", {
      level: 1,
      name: "Know why users get stuck, in one tap",
    }),
  ).toBeTruthy();
  expect(screen.getByRole("link", { name: /Browse components/ })).toBeTruthy();
  expect(screen.queryByRole("link", { name: /GitHub/ })).toBeNull();
  expect(screen.queryByText(/Requires Tailwind/)).toBeNull();

  const steps = within(screen.getByRole("list", { name: "How it works" }));
  expect(steps.getAllByRole("listitem")).toHaveLength(3);
  expect(steps.getByText("<EmojiFeedback />")).toBeTruthy();
  expect(steps.getByText("onSubmit={save}")).toBeTruthy();
  expect(steps.getByText("Coming soon")).toBeTruthy();
  expect(screen.queryByText(/shadcn@latest add/)).toBeNull();
});

test("each directory section holds groups of three cards named by title", () => {
  render(<LandingDirectory />);
  const sections = screen.getAllByRole("heading", { level: 2 });
  expect(sections.map((h) => h.textContent)).toEqual([
    "Where you will use them",
    "Or start from a component",
  ]);
  expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(5);
  const link = screen.getByRole("link", { name: "Toast Feedback" });
  expect(link.getAttribute("href")).toBe("/components/toast-feedback");
  expect(screen.getAllByRole("link")).toHaveLength(15);
});
