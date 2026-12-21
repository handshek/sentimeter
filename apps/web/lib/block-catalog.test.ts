import { expect, test } from "bun:test";
import { blockDocs, getBlockDoc, getBlockFiles } from "./block-catalog";
import { blockUsage } from "./block-usage";
import { getBlockMarkdown } from "./block-markdown";
import { getAgentIndex } from "./widget-markdown";
import { installCommandsFor, namespacedCommandFor } from "./install-access";
import { REGISTRY_URL, SITE_URL } from "registry/site.config";
import { GET } from "@/app/(site)/components/patterns/[slug]/markdown/route";

const live = { INSTALL_COMMANDS: "live" };

test("the six blocks expose URL installs and planned namespaced commands", () => {
  expect(blockDocs.map((block) => block.slug)).toEqual([
    "floating-feedback",
    "report-problem",
    "error-feedback",
    "was-this-helpful",
    "after-task-rating",
    "cancel-flow-survey",
  ]);
  expect(blockDocs.map((block) => block.situationGroup)).toEqual([
    "When something breaks",
    "When something breaks",
    "When something breaks",
    "After something works",
    "After something works",
    "When someone leaves",
  ]);
  for (const block of blockDocs) {
    expect(block.kind).toBe("Pattern");
    expect(installCommandsFor(block.registryName, live)!.bun).toBe(
      `bunx shadcn@latest add "${REGISTRY_URL}/r/${block.slug}.json"`,
    );
    expect(namespacedCommandFor(block.registryName, live)).toBe(
      `bunx shadcn@latest add @sentimeter/${block.slug}`,
    );
    expect(getBlockFiles(block)).toContain(
      block.slug === "error-feedback"
        ? "app/error.tsx"
        : `components/sentimeter/blocks/${block.slug}.tsx`,
    );
  }
  expect(getBlockDoc("not-a-block")).toBeUndefined();
});

test("agent and Markdown documents describe every installable block", async () => {
  const index = getAgentIndex(live);
  for (const block of blockDocs) {
    const command = installCommandsFor(block.registryName, live)!.bun;
    expect(index).toContain(
      `${SITE_URL}/components/patterns/${block.slug}/markdown`,
    );
    expect(index).toContain(command);
    const response = await GET(new Request("https://example.com"), {
      params: Promise.resolve({ slug: block.slug }),
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe(
      "text/markdown; charset=utf-8",
    );
    const markdown = await response.text();
    expect(markdown).toContain(`# ${block.name}`);
    expect(getBlockMarkdown(block, live)).toContain(command);
    expect(markdown).toContain("sends or stores nothing");
    for (const file of getBlockFiles(block)) {
      expect(markdown).toContain(file);
    }
  }
  expect(getBlockMarkdown(getBlockDoc("cancel-flow-survey")!)).toContain(
    "Keep my plan closes the dialog and neither saves nor cancels anything",
  );
  expect(getBlockMarkdown(getBlockDoc("error-feedback")!)).toContain(
    "Try again calls reset",
  );
});

test("every pattern's Markdown carries its import, usage and props, from the same sources as the page", () => {
  for (const block of blockDocs) {
    const markdown = getBlockMarkdown(block, {});
    expect(markdown).toContain(`Import \`${block.exportName}\``);
    expect(markdown).toContain("from `@/");
    expect(markdown).toContain(blockUsage[block.slug]);
    for (const row of block.props) {
      expect(markdown).toContain(`| ${row.prop} |`);
    }
  }
  const cancel = getBlockMarkdown(getBlockDoc("cancel-flow-survey")!, {});
  expect(cancel).toContain(
    "| cancelPlan | () => void \\| Promise<void> | required |",
  );
  expect(cancel).toContain("endsOn");
  expect(getBlockMarkdown(getBlockDoc("report-problem")!, {})).toContain(
    "ProblemReport",
  );
});

test("an unknown block Markdown document returns 404", async () => {
  const response = await GET(new Request("https://example.com"), {
    params: Promise.resolve({ slug: "not-a-block" }),
  });
  expect(response.status).toBe(404);
  expect(await response.text()).toBe("Block not found.");
});
