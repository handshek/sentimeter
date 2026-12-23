import { expect, test } from "bun:test";
import { getBlockDoc } from "./block-catalog";
import { getWidgetDoc } from "./widget-catalog";
import { getAgentIndex } from "./widget-markdown";

test("llms.txt says when to use Sentimeter before how, and every page it picks exists under that name", () => {
  const index = getAgentIndex({});
  const [, rest = ""] = index.split("## When to use Sentimeter");
  const [section = "", after] = rest.split("## Getting Started");
  expect(after).toBeDefined();
  expect(section).toContain("Without a handler nothing is saved.");

  const links = [
    ...section.matchAll(/\[([^\]]+)\]\(\S+\/components\/(\S+)\/markdown\)/g),
  ];
  expect(links.length).toBeGreaterThan(0);
  for (const [, name, path] of links) {
    const doc = path!.startsWith("patterns/")
      ? getBlockDoc(path!.replace("patterns/", ""))
      : getWidgetDoc(path!);
    expect(doc?.name).toBe(name!);
  }
});
