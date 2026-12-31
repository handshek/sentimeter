import { afterEach, expect, test } from "bun:test";
import { cleanup, render, screen, within } from "@testing-library/react";
import { BlockStage } from "@/components/docs/block-stage";
import { HeroSection } from "./hero-section";
import { LandingDirectory } from "./landing-directory";
import { WhySection } from "./why-section";

afterEach(cleanup);

// A detached container keeps the test DOM from trying to load the demo URL.
function renderHero(installCommands: "locked" | "live") {
  const saved = process.env.INSTALL_COMMANDS;
  try {
    process.env.INSTALL_COMMANDS = installCommands;
    return render(<HeroSection />, {
      container: document.createElement("div"),
    });
  } finally {
    if (saved === undefined) delete process.env.INSTALL_COMMANDS;
    else process.env.INSTALL_COMMANDS = saved;
  }
}

test("the hero promises one thing and points to the components", () => {
  const hero = renderHero("locked");
  expect(
    hero.getByRole("heading", {
      level: 1,
      name: "Feedback components for your shadcn app",
    }),
  ).toBeTruthy();
  const browse = hero.getByRole("link", { name: "Browse components" });
  expect(browse.getAttribute("href")).toBe("#components");
  expect(hero.queryByRole("list", { name: "How it works" })).toBeNull();
  expect(hero.queryByText(/shadcn@latest add/)).toBeNull();
  expect(hero.getByText("Installation coming soon")).toBeTruthy();
  const demo = hero.getByTitle("Floating feedback button demo");
  expect(demo.getAttribute("src")).toBe("/block-frame/floating-feedback");
});

test("the billing demo offers feedback at the point of failure", () => {
  render(<BlockStage slug="floating-feedback" />);
  expect(screen.getByText("Couldn’t save changes.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Feedback" })).toBeTruthy();
});

test("when installation is live the hero installs the demonstrated block", () => {
  const hero = renderHero("live");
  expect(hero.getByRole("button", { name: "Copy command" })).toBeTruthy();
  expect(
    hero.getByText(/shadcn@latest add .*floating-feedback\.json/),
  ).toBeTruthy();
  expect(hero.queryByText("Installation coming soon")).toBeNull();
});

test("the why section names the problem and the one-tap answer", () => {
  render(<WhySection />);
  expect(
    screen.getByRole("heading", {
      level: 2,
      name: "Your app will break. Let users tell you.",
    }),
  ).toBeTruthy();
  expect(screen.getByText(/in one tap/)).toBeTruthy();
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
