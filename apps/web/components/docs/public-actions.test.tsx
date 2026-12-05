import { afterEach, expect, test } from "bun:test";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { CodeBlock } from "./code-block";
import { CopyButton } from "./copy-button";
import { WidgetDemo } from "./widget-demo";
import { WidgetDocsContent } from "./widget-docs-content";
import { WidgetInstallCommand } from "./widget-install-command";
import {
  getInstallCommands,
  REGISTRY_BASE_URL,
  widgetDocs,
} from "@/lib/widget-catalog";
import { LOCKED_COMMAND } from "@/lib/install-access";

// Any thank-you a rating can finish with.
const THANKS =
  /^(Thanks for the feedback!|Thanks, we'll look into it\.|Glad it worked!)$/;

const originalClipboard = Object.getOwnPropertyDescriptor(
  navigator,
  "clipboard",
);

const starDoc = widgetDocs.find((doc) => doc.slug === "star-rating")!;
const emojiDoc = widgetDocs.find((doc) => doc.slug === "emoji-feedback")!;

afterEach(() => {
  cleanup();
  if (originalClipboard) {
    Object.defineProperty(navigator, "clipboard", originalClipboard);
  } else {
    Reflect.deleteProperty(navigator, "clipboard");
  }
});

test("local demo submits without a request and resets selection with keyboard focus", async () => {
  const originalFetch = globalThis.fetch;
  let requests = 0;
  globalThis.fetch = Object.assign(
    async () => {
      requests += 1;
      throw new Error("A local preview must not make a request");
    },
    { preconnect: originalFetch.preconnect },
  );

  try {
    const view = render(<WidgetDemo widget={starDoc} />);
    const reaction = screen
      .getAllByRole("button")
      .find((button) => button.hasAttribute("aria-pressed"))!;
    fireEvent.click(reaction);
    expect(reaction.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await screen.findByText(THANKS);
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    const firstReaction = screen
      .getAllByRole("button")
      .find((button) => button.hasAttribute("aria-pressed"))!;
    expect(firstReaction.getAttribute("aria-pressed")).toBe("false");
    expect(document.activeElement).toBe(firstReaction);
    fireEvent.click(firstReaction);
    view.rerender(<WidgetDemo widget={starDoc} options={{ size: "lg" }} />);
    expect(
      screen
        .getAllByRole("button")
        .filter((button) => button.getAttribute("aria-pressed") === "true"),
    ).toHaveLength(0);
    const resizedReaction = screen
      .getAllByRole("button")
      .find((button) => button.hasAttribute("aria-pressed"))!;
    fireEvent.click(resizedReaction);
    view.rerender(
      <WidgetDemo
        widget={starDoc}
        options={{ size: "lg", layout: "inline" }}
      />,
    );
    expect(
      screen
        .getAllByRole("button")
        .filter((button) => button.getAttribute("aria-pressed") === "true"),
    ).toHaveLength(0);
    expect(requests).toBe(0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("copy failure offers the exact text and never claims success; retry announces success", async () => {
  let attempts = 0;
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      async writeText(text: string) {
        expect(text).toBe("bunx shadcn@latest add @sentimeter/emoji-feedback");
        if (++attempts === 1) throw new Error("Clipboard permission denied");
      },
    },
  });
  render(
    <CopyButton text="bunx shadcn@latest add @sentimeter/emoji-feedback" />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Copy code" }));
  await screen.findByRole("alert");
  expect(screen.queryByRole("button", { name: "Copied" })).toBeNull();
  expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe(
    "bunx shadcn@latest add @sentimeter/emoji-feedback",
  );

  fireEvent.click(screen.getByRole("button", { name: "Copy code" }));
  await screen.findByRole("button", { name: "Copied" });
  expect(screen.getByRole("status").textContent).toContain(
    "copied to clipboard",
  );
  expect(screen.queryByRole("alert")).toBeNull();
});

test("copy as Markdown announces what was copied", async () => {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { async writeText() {} },
  });
  render(<CopyButton text="# Star Rating" label="Copy as Markdown" />);
  fireEvent.click(screen.getByRole("button", { name: "Copy as Markdown" }));
  await screen.findByRole("button", { name: "Copied" });
  expect(screen.getByRole("status").textContent).toBe(
    "Markdown copied to clipboard.",
  );
});

test("a package manager chosen once is used by every install command, including later pages", () => {
  localStorage.clear();
  try {
    render(
      <>
        <WidgetInstallCommand commands={getInstallCommands("emoji-feedback")} />
        <WidgetInstallCommand commands={getInstallCommands("star-rating")} />
      </>,
    );
    fireEvent.mouseDown(screen.getAllByRole("tab", { name: "pnpm" })[0]!, {
      button: 0,
    });
    expect(
      screen.getByText(
        `pnpm dlx shadcn@latest add "${REGISTRY_BASE_URL}/star-rating.json"`,
      ),
    ).toBeTruthy();

    cleanup();
    render(
      <WidgetInstallCommand commands={getInstallCommands("like-dislike")} />,
    );
    expect(
      screen.getByText(
        `pnpm dlx shadcn@latest add "${REGISTRY_BASE_URL}/like-dislike.json"`,
      ),
    ).toBeTruthy();
  } finally {
    localStorage.clear();
  }
});

test("a new package manager choice still applies when storage rejects writes", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage")!;
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: () => "yarn",
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    },
  });
  try {
    render(
      <WidgetInstallCommand commands={getInstallCommands("star-rating")} />,
    );
    fireEvent.mouseDown(screen.getByRole("tab", { name: "pnpm" }), {
      button: 0,
    });
    expect(screen.getByRole("tab", { selected: true }).textContent).toBe(
      "pnpm",
    );
  } finally {
    Object.defineProperty(globalThis, "localStorage", original);
  }
});

test("FeedbackForm preview completes locally and Reset restores the empty field and focus", async () => {
  const form = widgetDocs.find((widget) => widget.slug === "feedback-form")!;
  render(<WidgetDemo widget={form} />);
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "The save button did nothing." },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  await screen.findByText("Got it. Sorry about that.");
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  const field = screen.getByRole("textbox") as HTMLTextAreaElement;
  expect(field.value).toBe("");
  expect(document.activeElement).toBe(field);
  expect(
    screen.getByRole("button", { name: "Send" }).hasAttribute("disabled"),
  ).toBe(true);
});

test("Survey preview resets its reason and restores keyboard focus", async () => {
  const survey = widgetDocs.find((widget) => widget.slug === "survey")!;
  render(<WidgetDemo widget={survey} />);
  fireEvent.click(screen.getByRole("radio", { name: "Something didn't work" }));
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "Exports kept timing out." },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  await screen.findByText("Thanks for telling us.");
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  const firstReason = screen.getByRole("radio", { name: "Too expensive" });
  expect(firstReason.getAttribute("aria-checked")).toBe("false");
  expect(document.activeElement).toBe(firstReason);
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(
    screen.getByRole("button", { name: "Send" }).hasAttribute("disabled"),
  ).toBe(true);
});

test("variant switch moves with arrow keys, keeps one tab stop, and changes the code", () => {
  render(<WidgetDocsContent widget={emojiDoc} installCommands={null} />);
  const card = screen.getByRole("radio", { name: "Card" });
  expect(screen.getByRole("radio", { name: "Inline" }).tabIndex).toBe(-1);
  fireEvent.keyDown(card, { key: "ArrowRight" });
  const inline = screen.getByRole("radio", { name: "Inline" });
  expect(inline.getAttribute("aria-checked")).toBe("true");
  expect(document.activeElement).toBe(inline);
  const preview = document.getElementById("preview")!;
  fireEvent.mouseDown(within(preview).getByRole("tab", { name: "Code" }), {
    button: 0,
  });
  expect(preview.textContent).toContain('variant="inline"');
});

test("toolbar Reset clears the preview and brings it back from the Code tab", () => {
  render(<WidgetDocsContent widget={emojiDoc} installCommands={null} />);
  const [preview] = screen.getAllByRole("group", {
    name: "Emoji Feedback example",
  });
  const bad = within(preview!).getByRole("radio", { name: "Bad" });
  fireEvent.click(bad);
  expect((bad as HTMLInputElement).checked).toBe(true);
  const [mainCode] = screen.getAllByRole("tab", { name: "Code" });
  fireEvent.mouseDown(mainCode!, { button: 0 });
  const [mainReset] = screen.getAllByRole("button", { name: "Reset" });
  fireEvent.click(mainReset!);
  const [mainPreview] = screen.getAllByRole("tab", { name: "Preview" });
  expect(mainPreview!.getAttribute("aria-selected")).toBe("true");
  const fresh = within(
    screen.getAllByRole("group", { name: "Emoji Feedback example" })[0]!,
  ).getByRole("radio", { name: "Bad" }) as HTMLInputElement;
  expect(fresh.checked).toBe(false);
});

test("an example renders its code live and prints the same code", () => {
  render(<WidgetDocsContent widget={emojiDoc} installCommands={null} />);
  const example = document.getElementById("example-negative")!;
  fireEvent.click(within(example).getByRole("radio", { name: "Great" }));
  expect(within(example).queryByRole("textbox")).toBeNull();
  fireEvent.click(within(example).getByRole("radio", { name: "Awful" }));
  expect(within(example).getByRole("textbox")).toBeTruthy();
  fireEvent.mouseDown(within(example).getByRole("tab", { name: "Code" }), {
    button: 0,
  });
  expect(example.textContent).toContain(
    '<EmojiFeedbackNote when="negative" placeholder="What went wrong?" />',
  );
});

test("every emoji example has a live preview", () => {
  for (const example of emojiDoc.primitive!.examples) {
    const view = render(
      <WidgetDemo widget={emojiDoc} exampleId={example.id} framed={false} />,
    );
    expect(
      view.container.querySelector(
        '[data-slot="emoji-feedback"], [data-slot="emoji-feedback-faces"]',
      ),
    ).toBeTruthy();
    const title = example.code.match(
      /<EmojiFeedbackTitle>(.+)<\/EmojiFeedbackTitle>/,
    )?.[1];
    if (title) expect(view.container.textContent).toContain(title);
    view.unmount();
  }
});

test("a copy result for the previous text clears when the text changes", async () => {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      async writeText() {},
    },
  });
  const view = render(<CopyButton text="old-key" label="Copy key" />);
  fireEvent.click(screen.getByRole("button", { name: "Copy key" }));
  await screen.findByRole("button", { name: "Copied" });

  view.rerender(<CopyButton text="new-key" label="Copy key" />);

  expect(screen.getByRole("button", { name: "Copy key" })).toBeTruthy();
  expect(screen.getByRole("status").textContent).toBe("");

  view.rerender(<CopyButton text="old-key" label="Copy key" />);

  expect(screen.getByRole("button", { name: "Copy key" })).toBeTruthy();
  expect(screen.getByRole("status").textContent).toBe("");
});

test("Response preview sits under a mock answer and Reset clears a Bad vote", () => {
  const response = widgetDocs.find((doc) => doc.slug === "response-feedback")!;
  render(<WidgetDemo widget={response} />);
  expect(
    screen.getByText(/The source lands in components\/sentimeter/),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Bad response" }));
  expect(screen.getByRole("button", { name: "Too long" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  expect(screen.queryByRole("button", { name: "Too long" })).toBeNull();
  expect(
    screen
      .getByRole("button", { name: "Bad response" })
      .getAttribute("aria-pressed"),
  ).toBe("false");
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Good response" }),
  );
});

test("Toast pages load each example in its own frame and Reset reloads it", () => {
  const toast = widgetDocs.find((doc) => doc.slug === "toast-feedback")!;
  // test-setup disables frame loading, and happy-dom logs each skipped frame.
  const consoleError = console.error;
  console.error = () => {};
  try {
    render(<WidgetDocsContent widget={toast} installCommands={null} />);
    expect(screen.queryByRole("radio", { name: "Stacked" })).toBeNull();
    const frames = screen.getAllByTitle("Toast Feedback preview");
    expect(frames.map((frame) => frame.getAttribute("src"))).toEqual([
      "/widget-frame/toast-feedback/preview",
      "/widget-frame/toast-feedback/fetch",
      "/widget-frame/toast-feedback/no-dead-clicks",
      "/widget-frame/toast-feedback/words",
    ]);
    const [mainReset] = screen.getAllByRole("button", { name: "Reset" });
    fireEvent.click(mainReset!);
    expect(screen.getAllByTitle("Toast Feedback preview")[0]).not.toBe(
      frames[0],
    );
  } finally {
    console.error = consoleError;
  }
});

test("selecting text in the Selection preview opens its toolbar", async () => {
  const selection = widgetDocs.find(
    (doc) => doc.slug === "selection-feedback",
  )!;
  render(<WidgetDemo widget={selection} />);
  expect(screen.getByText("Select any text in this paragraph.")).toBeTruthy();
  const range = document.createRange();
  range.selectNodeContents(screen.getByText(/Each widget installs as source/));
  document.getSelection()!.removeAllRanges();
  document.getSelection()!.addRange(range);
  document.dispatchEvent(new Event("selectionchange"));
  expect(
    await screen.findByRole("toolbar", { name: "Feedback on selection" }),
  ).toBeTruthy();
  expect(screen.getByRole("button", { name: "Suggest edit" })).toBeTruthy();
  document.getSelection()!.removeAllRanges();
});

test("a locked install command shows a blurred placeholder under Coming soon", () => {
  render(<WidgetInstallCommand commands={null} />);
  const placeholder = screen.getByText(LOCKED_COMMAND);
  expect(placeholder.closest("[inert]")).toBeTruthy();
  expect(screen.getByText("Install command")).toBeTruthy();
  expect(screen.getByText("Coming soon")).toBeTruthy();
  expect(document.body.textContent).not.toContain("shadcn@latest");
  expect(
    screen
      .getByRole("button", { name: "Copy command", hidden: true })
      .closest("[inert]"),
  ).toBeTruthy();
});

test("a locked code block disables copy and names what is coming", () => {
  render(
    <CodeBlock
      code={LOCKED_COMMAND}
      label="Namespaced Installation"
      lang="sh"
      locked
    />,
  );
  expect(screen.getByText(LOCKED_COMMAND).closest("[inert]")).toBeTruthy();
  expect(
    screen.getByText("Namespaced Installation", { selector: ".sr-only" }),
  ).toBeTruthy();
  expect(
    screen
      .getByRole("button", { name: "Copy code", hidden: true })
      .closest("[inert]"),
  ).toBeTruthy();
});
