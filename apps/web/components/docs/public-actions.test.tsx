import { afterEach, expect, test } from "bun:test";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { BlockPreview } from "./block-preview";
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
  window.history.replaceState(null, "", "/");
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
    const checked = () =>
      (screen.getAllByRole("radio") as HTMLInputElement[]).filter(
        (radio) => radio.checked,
      );
    fireEvent.click(screen.getByRole("radio", { name: "4 stars" }));
    expect(checked().map((radio) => radio.value)).toEqual(["4"]);
    fireEvent.click(screen.getByRole("button", { name: /Send/ }));
    await screen.findByText(THANKS);
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    const firstStar = screen.getAllByRole("radio")[0]!;
    expect(checked()).toHaveLength(0);
    expect(document.activeElement).toBe(firstStar);
    fireEvent.click(firstStar);
    view.rerender(<WidgetDemo widget={starDoc} options={{ size: "lg" }} />);
    expect(checked()).toHaveLength(0);
    fireEvent.click(screen.getAllByRole("radio")[0]!);
    view.rerender(
      <WidgetDemo
        widget={starDoc}
        options={{ size: "lg", layout: "inline" }}
      />,
    );
    expect(checked()).toHaveLength(0);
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
        expect(text).toBe("bunx shadcn@latest add @sentimeter/feedback");
        if (++attempts === 1) throw new Error("Clipboard permission denied");
      },
    },
  });
  render(<CopyButton text="bunx shadcn@latest add @sentimeter/feedback" />);
  fireEvent.click(screen.getByRole("button", { name: "Copy code" }));
  await screen.findByRole("alert");
  expect(screen.queryByRole("button", { name: "Copied" })).toBeNull();
  expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe(
    "bunx shadcn@latest add @sentimeter/feedback",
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
        <WidgetInstallCommand commands={getInstallCommands("feedback")} />
        <WidgetInstallCommand commands={getInstallCommands("feedback-form")} />
      </>,
    );
    fireEvent.mouseDown(screen.getAllByRole("tab", { name: "pnpm" })[0]!, {
      button: 0,
    });
    expect(
      screen.getByText(
        `pnpm dlx shadcn@latest add "${REGISTRY_BASE_URL}/feedback-form.json"`,
      ),
    ).toBeTruthy();

    cleanup();
    render(<WidgetInstallCommand commands={getInstallCommands("survey")} />);
    expect(
      screen.getByText(
        `pnpm dlx shadcn@latest add "${REGISTRY_BASE_URL}/survey.json"`,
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
    render(<WidgetInstallCommand commands={getInstallCommands("survey")} />);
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

test("FeedbackForm preview completes locally and Reset restores the opening card and focus", async () => {
  const form = widgetDocs.find((widget) => widget.slug === "feedback-form")!;
  render(<WidgetDemo widget={form} />);
  fireEvent.change(await screen.findByRole("textbox", { name: "Note" }), {
    target: { value: "The save button did nothing." },
  });
  fireEvent.click(screen.getByRole("button", { name: /^Send/ }));
  await screen.findByText("Got it. We read every message.");
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  const bug = screen.getByRole("radio", { name: "Bug" }) as HTMLInputElement;
  expect(bug.checked).toBe(true);
  expect(document.activeElement).toBe(bug);
  expect(
    (screen.getByRole("textbox", { name: "Note" }) as HTMLTextAreaElement)
      .value,
  ).toBe("");
  expect(
    screen.getByRole("button", { name: /^Send/ }).hasAttribute("disabled"),
  ).toBe(true);
});

test("Survey preview opens on its intro, moves step by step, and Reset returns to the intro", () => {
  const survey = widgetDocs.find((widget) => widget.slug === "survey")!;
  render(<WidgetDemo widget={survey} />);
  expect(screen.getByText("Got two minutes?")).toBeTruthy();
  expect(screen.queryByText("1 of 4")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Start" }));
  expect(screen.getByText("1 of 4")).toBeTruthy();
  fireEvent.click(screen.getByRole("radio", { name: "Great" }));
  fireEvent.click(screen.getByRole("button", { name: /^Next/ }));
  expect(screen.getByText("2 of 4")).toBeTruthy();
  expect(
    screen.getByText("How likely are you to recommend Acme?"),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  expect(screen.getByText("Got two minutes?")).toBeTruthy();
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Start" }),
  );
  expect(
    (screen.getAllByRole("radio", { hidden: true }) as HTMLInputElement[]).some(
      (radio) => radio.checked,
    ),
  ).toBe(false);
});

test("every NPS and survey example has a live preview", () => {
  for (const slug of ["nps", "survey"]) {
    const doc = widgetDocs.find((widget) => widget.slug === slug)!;
    for (const example of doc.primitive!.examples) {
      const view = render(
        <WidgetDemo widget={doc} exampleId={example.id} framed={false} />,
      );
      expect(
        view.container.querySelector(
          '[data-slot="feedback"], [data-slot="survey"], [role="radiogroup"]',
        ),
      ).toBeTruthy();
      const title = example.code.match(
        /<FeedbackTitle>(.+)<\/FeedbackTitle>/,
      )?.[1];
      if (title) expect(view.container.textContent).toContain(title);
      view.unmount();
    }
  }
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

test("switching from Preview to Code and back preserves the rating and its note", () => {
  render(<WidgetDocsContent widget={emojiDoc} installCommands={null} />);
  const panel = within(screen.getByRole("region", { name: "Live Preview" }));
  expect(panel.queryByText("Component Example code")).toBeNull();
  fireEvent.click(panel.getByRole("radio", { name: "Bad" }));
  fireEvent.change(panel.getByRole("textbox", { name: "Note" }), {
    target: { value: "The page was hard to navigate." },
  });

  fireEvent.mouseDown(panel.getByRole("tab", { name: "Code" }), { button: 0 });
  expect(panel.getByRole("tabpanel", { name: "Code" })).toBeTruthy();
  expect(panel.queryByRole("textbox", { name: "Note" })).toBeNull();
  expect(panel.queryByRole("radio", { name: "Bad" })).toBeNull();
  fireEvent.mouseDown(panel.getByRole("tab", { name: "Preview" }), {
    button: 0,
  });

  expect(panel.getByRole("radio", { name: "Bad", checked: true })).toBeTruthy();
  expect(
    (panel.getByRole("textbox", { name: "Note" }) as HTMLTextAreaElement).value,
  ).toBe("The page was hard to navigate.");
});

test("switching the pattern preview to Code and back keeps the same frame until reload", () => {
  const consoleError = console.error;
  console.error = () => {};
  try {
    render(
      <BlockPreview
        slug="report-problem"
        title="Report a problem"
        installCommand={null}
        usage="<ReportProblem />"
      />,
    );
    const frame = screen.getByTitle("Report a problem preview");
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Code" }), {
      button: 0,
    });
    expect(screen.getByRole("tabpanel", { name: "Code" })).toBeTruthy();
    expect(screen.queryByRole("tabpanel", { name: "Preview" })).toBeNull();
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Preview" }), {
      button: 0,
    });
    expect(screen.getByTitle("Report a problem preview") === frame).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Reload example" }));
    expect(screen.getByTitle("Report a problem preview") === frame).toBe(false);
  } finally {
    console.error = consoleError;
  }
});

test("toolbar Reset clears the rating and note and returns focus to the preview", () => {
  render(<WidgetDocsContent widget={emojiDoc} installCommands={null} />);
  const panel = within(screen.getByRole("region", { name: "Live Preview" }));
  fireEvent.click(panel.getByRole("radio", { name: "Bad" }));
  fireEvent.change(panel.getByRole("textbox", { name: "Note" }), {
    target: { value: "A draft to discard." },
  });
  fireEvent.mouseDown(panel.getByRole("tab", { name: "Code" }), { button: 0 });
  fireEvent.click(panel.getByRole("button", { name: "Reset" }));

  const preview = within(panel.getByRole("tabpanel", { name: "Preview" }));
  expect(preview.queryByRole("radio", { checked: true })).toBeNull();
  expect(
    document.activeElement === preview.getByRole("radio", { name: "Awful" }),
  ).toBe(true);
  fireEvent.click(preview.getByRole("radio", { name: "Bad" }));
  expect(
    (preview.getByRole("textbox", { name: "Note" }) as HTMLTextAreaElement)
      .value,
  ).toBe("");
});

function chooseExample(title: string) {
  const examples = within(screen.getByRole("group", { name: "Examples" }));
  fireEvent.click(examples.getByRole("button", { name: title }));
}

test("send and retry examples are visible immediately and the full list expands in place", () => {
  render(<WidgetDocsContent widget={emojiDoc} installCommands={null} />);
  const examples = within(screen.getByRole("group", { name: "Examples" }));
  expect(examples.getByRole("button", { name: "Send on pick" })).toBeTruthy();
  chooseExample("Error");
  expect(window.location.hash).toBe("#example-error");
  expect(
    examples.getByRole("button", { name: "Error", pressed: true }),
  ).toBeTruthy();
  expect(examples.queryByRole("button", { name: "Require a note" })).toBeNull();
  chooseExample("7 more");
  chooseExample("Require a note");
  chooseExample("Fewer");
  expect(
    examples.getByRole("button", { name: "Require a note", pressed: true }),
  ).toBeTruthy();
  expect(window.location.hash).toBe("#example-required");
});

test("one preview switches examples, keeps the code in sync and links to the choice", () => {
  render(<WidgetDocsContent widget={emojiDoc} installCommands={null} />);
  const example = screen.getByRole("region", { name: "Live Preview" });
  expect(example.nextElementSibling?.querySelector("h2")?.textContent).toBe(
    "Installation",
  );
  fireEvent.click(within(example).getByRole("radio", { name: "Inline" }));
  chooseExample("7 more");
  chooseExample("Ask why only after a low pick");
  expect(window.location.hash).toBe("#example-negative");
  expect(
    within(example).getByText(/^when="negative" opens the note/),
  ).toBeTruthy();
  expect(
    within(example).getByText(
      "Examples run locally. Nothing is sent or stored.",
    ),
  ).toBeTruthy();
  expect(screen.queryByRole("radio", { name: "Inline" })).toBeNull();
  expect(
    screen.getAllByRole("group", { name: "Emoji Feedback example" }),
  ).toHaveLength(1);
  fireEvent.click(within(example).getByRole("radio", { name: "Great" }));
  expect(within(example).queryByRole("textbox")).toBeNull();
  fireEvent.click(within(example).getByRole("radio", { name: "Awful" }));
  expect(within(example).getByRole("textbox")).toBeTruthy();
  fireEvent.mouseDown(within(example).getByRole("tab", { name: "Code" }), {
    button: 0,
  });
  expect(example.textContent).toContain(
    '<FeedbackNote when="negative" placeholder="What went wrong?" />',
  );
  expect(screen.getByRole("region", { name: "Usage" }).textContent).toContain(
    'when="negative"',
  );
  chooseExample("Default");
  expect(example.textContent).toContain('variant="inline"');
  fireEvent.mouseDown(within(example).getByRole("tab", { name: "Preview" }), {
    button: 0,
  });
  expect(
    within(example).queryByRole("radio", { checked: true, name: "Awful" }),
  ).toBeNull();
});

test("a bookmarked example loads directly and survives a jump to installation", () => {
  window.history.replaceState(null, "", "#example-negative");
  render(<WidgetDocsContent widget={emojiDoc} installCommands={null} />);
  expect(
    screen.getByRole("button", {
      name: "Ask why only after a low pick",
      pressed: true,
    }),
  ).toBeTruthy();
  expect(
    screen.getByRole("radiogroup", { name: "How was checkout?" }),
  ).toBeTruthy();
  window.history.replaceState(null, "", "#installation");
  fireEvent(window, new Event("hashchange"));
  expect(
    screen.getByRole("radiogroup", { name: "How was checkout?" }),
  ).toBeTruthy();
});

test("every emoji example has a live preview", () => {
  for (const example of emojiDoc.primitive!.examples) {
    const view = render(
      <WidgetDemo widget={emojiDoc} exampleId={example.id} framed={false} />,
    );
    expect(
      view.container.querySelector(
        '[data-slot="feedback"], [data-slot="feedback-choices"]',
      ),
    ).toBeTruthy();
    const title = example.code.match(
      /<FeedbackTitle>(.+)<\/FeedbackTitle>/,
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

test("Response preview sits under a mock answer and Reset clears a thumbs down", () => {
  const response = widgetDocs.find((doc) => doc.slug === "response-feedback")!;
  render(<WidgetDemo widget={response} />);
  expect(
    screen.getByText(/The source lands in your components folder/),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole("radio", { name: "No" }));
  expect(screen.getByRole("checkbox", { name: "Too long" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  expect(screen.queryByRole("checkbox", { name: "Too long" })).toBeNull();
  const yes = screen.getByRole("radio", { name: "Yes" }) as HTMLInputElement;
  expect(
    (screen.getByRole("radio", { name: "No" }) as HTMLInputElement).checked,
  ).toBe(false);
  expect(document.activeElement).toBe(yes);
});

test("Toast loads only the chosen frame and Reset reloads it", () => {
  const toast = widgetDocs.find((doc) => doc.slug === "toast-feedback")!;
  // test-setup disables frame loading, and happy-dom logs each skipped frame.
  const consoleError = console.error;
  console.error = () => {};
  try {
    render(<WidgetDocsContent widget={toast} installCommands={null} />);
    expect(screen.queryByRole("radio", { name: "Stacked" })).toBeNull();
    const frame = () => screen.getByTitle("Toast Feedback preview");
    expect(frame().getAttribute("src")).toBe(
      "/widget-frame/toast-feedback/preview",
    );
    chooseExample("2 more");
    const urls = toast.examples.map(({ previewLabel, title }) => {
      chooseExample(previewLabel ?? title);
      return frame().getAttribute("src");
    });
    expect(urls).toEqual([
      "/widget-frame/toast-feedback/fetch",
      "/widget-frame/toast-feedback/no-dead-clicks",
      "/widget-frame/toast-feedback/words",
    ]);
    const before = frame();
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(frame()).not.toBe(before);
    expect(frame().getAttribute("src")).toBe(
      "/widget-frame/toast-feedback/words",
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
  range.selectNodeContents(
    screen.getByText(/Each component installs as source/),
  );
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
