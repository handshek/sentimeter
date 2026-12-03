import { expect, test } from "bun:test";
import { blockDocs } from "./block-catalog";
import { getBlockMarkdown } from "./block-markdown";
import {
  INSTALL_COMING_SOON,
  installCommandsFor,
  namespacedCommandFor,
} from "./install-access";
import { widgetDocs } from "./widget-catalog";
import { getAgentIndex, getWidgetMarkdown } from "./widget-markdown";

const live = { INSTALL_COMMANDS: "live" };

test("install commands stay locked unless INSTALL_COMMANDS is live", () => {
  for (const environment of [{}, { INSTALL_COMMANDS: "true" }]) {
    expect(installCommandsFor("emoji-feedback", environment)).toBeNull();
    expect(namespacedCommandFor("emoji-feedback", environment)).toBeNull();
  }
  expect(installCommandsFor("emoji-feedback", live)!.npm).toStartWith(
    "npx shadcn@latest add ",
  );
});

test("locked Markdown exports say installation is coming soon and print no command", () => {
  const exports = [
    getAgentIndex({}),
    getWidgetMarkdown(widgetDocs[0]!, {}),
    getBlockMarkdown(blockDocs[0]!, {}),
  ];
  for (const markdown of exports) {
    expect(markdown).toContain(INSTALL_COMING_SOON);
    expect(markdown).not.toContain("shadcn@latest add");
  }
  expect(getWidgetMarkdown(widgetDocs[0]!, live)).toContain(
    "bunx shadcn@latest add ",
  );
});
