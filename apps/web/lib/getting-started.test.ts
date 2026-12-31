import { expect, test } from "bun:test";
import { GET } from "@/app/(site)/components/getting-started/markdown/route";
import { REQUIREMENTS_LINE } from "./requirements";
import { LOCKED_COMMAND } from "./install-access";
import { REGISTRY_URL } from "registry/site.config";
import { getGettingStartedMarkdown } from "./getting-started";
import { getAgentIndex } from "./widget-markdown";

test("the Getting Started route serves Markdown with the requirement and payload, and no install command while locked", async () => {
  const response = GET();
  expect(response.headers.get("Content-Type")).toContain("text/markdown");
  const markdown = await response.text();
  expect(markdown).toContain(REQUIREMENTS_LINE);
  expect(markdown).toContain("{ value, label, tone, note, choices }");
  expect(markdown).not.toContain("shadcn@latest add");
  expect(markdown).not.toContain(LOCKED_COMMAND);
  expect(markdown).not.toContain(REGISTRY_URL);
  expect(markdown).not.toContain("registries entry");
  expect(markdown).not.toContain("with this namespace");
  expect(markdown).toContain("coming soon");
  expect(getAgentIndex({})).toContain("/components/getting-started/markdown");
});

test("with install commands live, Getting Started shows the install and namespaced commands", () => {
  const markdown = getGettingStartedMarkdown({ INSTALL_COMMANDS: "live" });
  expect(markdown).toContain("shadcn@latest add");
  expect(markdown).toContain("add @sentimeter/");
  expect(markdown).toContain(REGISTRY_URL);
  expect(markdown).toContain("with this namespace");
});

test("the backend example keeps the face picker, optional note and Send", () => {
  const markdown = getGettingStartedMarkdown({});
  const backend = markdown.split("## 3. Connect your backend")[1]!;
  expect(backend).toContain("<Feedback onSubmit={saveFeedback}>");
  expect(backend).toContain("<FeedbackFaces />");
  expect(backend).toContain("<FeedbackNote ");
  expect(backend).toContain("<FeedbackSend />");
  expect(markdown).toContain(
    "Pick any face, add an optional note, then click Send.",
  );
});
