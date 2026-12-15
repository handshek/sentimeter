import { expect, test } from "bun:test";
import { docsTree } from "./docs-navigation";

test("the sidebar opens with Introduction, Installation and All components, then Components and Patterns", () => {
  const children = docsTree.children;
  const start = children.findIndex(
    (node) => node.type === "separator" && node.name === "Components",
  );
  const labelled = children
    .slice(0, start)
    .map((node) => ("name" in node ? String(node.name) : ""));
  expect(labelled).toEqual([
    "Get started",
    "Introduction",
    "Installation",
    "All components",
  ]);
  const pages = children.filter((node) => node.type === "page");
  expect(pages.slice(0, 3).map((page) => page.url)).toEqual([
    "/components/introduction",
    "/components/getting-started",
    "/components",
  ]);
  expect(
    children.filter((node) => node.type === "separator").map((s) => s.name),
  ).toEqual(["Get started", "Components", "Patterns"]);
});
