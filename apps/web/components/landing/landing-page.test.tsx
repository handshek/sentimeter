import { afterEach, expect, test } from "bun:test";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { HeroSection } from "./hero-section";
import { LandingDirectory } from "./landing-directory";
import { WhySection } from "./why-section";

afterEach(cleanup);

test("the hero promises one thing and points to the components", () => {
  render(<HeroSection />);
  expect(
    screen.getByRole("heading", {
      level: 1,
      name: "Feedback components for your shadcn app",
    }),
  ).toBeTruthy();
  const browse = screen.getByRole("link", { name: "Browse components" });
  expect(browse.getAttribute("href")).toBe("#components");
  expect(screen.queryByRole("list", { name: "How it works" })).toBeNull();
  expect(screen.queryByText(/shadcn@latest add/)).toBeNull();
  expect(
    screen.getByText("So users can tell you the moment something goes wrong."),
  ).toBeTruthy();
  expect(screen.queryByText(/coming soon/i)).toBeNull();
  expect(screen.getAllByRole("link")).toHaveLength(1);
});

test("the why section lets visitors try a report and start again", async () => {
  render(<WhySection />);
  const demo = within(
    screen.getByRole("region", {
      name: "Your app will break. Let users tell you.",
    }),
  );
  expect(demo.getByRole("radio", { name: "Bug", checked: true })).toBeTruthy();
  const note = demo.getByRole("textbox", { name: "Note" });
  fireEvent.change(note, { target: { value: "The payment button froze." } });
  fireEvent.click(demo.getByRole("button", { name: /^Send/ }));
  const again = await demo.findByRole("button", { name: "Try again" });
  fireEvent.click(again);
  expect(
    (demo.getByRole("textbox", { name: "Note" }) as HTMLTextAreaElement).value,
  ).toBe("");
});

test("the components come first in one row, then the patterns by group", () => {
  render(<LandingDirectory />);
  const sections = screen.getAllByRole("heading", { level: 2 });
  expect(sections.map((h) => h.textContent)).toEqual([
    "Components",
    "Where they fit",
  ]);
  const components = within(screen.getByRole("region", { name: "Components" }));
  expect(components.queryAllByRole("heading", { level: 4 })).toHaveLength(0);
  expect(
    components.getAllByRole("heading", { level: 3 }).map((h) => h.textContent),
  ).toEqual([
    "Emoji Feedback",
    "Like / Dislike",
    "Star Rating",
    "NPS",
    "Survey",
    "Feedback Form",
  ]);
  const link = screen.getByRole("link", { name: "Toast Feedback" });
  expect(link.getAttribute("href")).toBe("/components/toast-feedback");
  expect(screen.getAllByRole("link")).toHaveLength(15);
  expect(
    components
      .getByRole("link", { name: "Emoji Feedback" })
      .getAttribute("href"),
  ).toBe("/components/emoji-feedback");
});
