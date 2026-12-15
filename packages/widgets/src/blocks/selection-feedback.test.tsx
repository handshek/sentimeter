import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import {
  keepInside,
  placeNear,
  readSelection,
  SelectionFeedback,
  type SelectionFeedbackSubmission,
} from "./selection-feedback";

afterEach(() => {
  document.getSelection()?.removeAllRanges();
  cleanup();
});

function selectText(node: Node) {
  const range = document.createRange();
  range.selectNodeContents(node);
  const selection = document.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
  return selection;
}

async function selectAndWait(node: Node) {
  selectText(node);
  await act(async () => {
    document.dispatchEvent(new Event("selectionchange"));
    await new Promise((resolve) => requestAnimationFrame(resolve));
  });
}

test("readSelection collapses whitespace and ignores selections outside", () => {
  document.body.innerHTML =
    '<div id="doc"><p id="in">Install   the\n widget</p></div><p id="out">Out</p>';
  const doc = document.querySelector("#doc")!;
  assert.equal(
    readSelection(doc, selectText(document.querySelector("#in")!))?.quote,
    "Install the widget",
  );
  assert.equal(
    readSelection(doc, selectText(document.querySelector("#out")!)),
    null,
  );
  document.body.innerHTML = "";
});

test("readSelection keeps a triple-click on the last paragraph, which ends where the next block starts", () => {
  document.body.innerHTML =
    '<div id="doc"><p id="first">First.</p><p id="last">Last paragraph.</p></div><p id="after">After</p>';
  const doc = document.querySelector("#doc")!;
  const range = document.createRange();
  range.setStart(document.querySelector("#last")!.firstChild!, 0);
  range.setEnd(document.querySelector("#after")!, 0);
  const selection = document.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
  assert.equal(readSelection(doc, selection)?.quote, "Last paragraph.");

  // A range that reaches into the next block's text is not the same case.
  range.setEnd(document.querySelector("#after")!.firstChild!, 3);
  assert.equal(readSelection(doc, selection), null);
  document.body.innerHTML = "";
});

test("placeNear goes above the selection, or below where the top has no room", () => {
  const size = { width: 100, height: 40 };
  const viewport = { width: 400, height: 800 };
  const rect = { top: 300, bottom: 320, left: 100, width: 50 };
  assert.deepEqual(placeNear(rect, size, viewport), { top: 252, left: 75 });
  assert.equal(
    placeNear({ ...rect, top: 20, bottom: 40 }, size, viewport).top,
    48,
  );
});

test("Suggest edit opens the card with the quote and needs a suggestion", async () => {
  const sent: SelectionFeedbackSubmission[] = [];
  render(
    <SelectionFeedback onSubmit={(feedback) => void sent.push(feedback)}>
      <p>Saves through your own handler.</p>
    </SelectionFeedback>,
  );
  await selectAndWait(screen.getByText("Saves through your own handler."));
  screen.getByRole("toolbar", { name: "Feedback on selection" });
  fireEvent.click(screen.getByRole("button", { name: "Suggest edit" }));
  const card = screen.getByRole("dialog", { name: "Suggest edit" });
  assert.ok(card.textContent?.includes("Saves through your own handler."));
  const note = screen.getByRole("textbox", { name: "Suggested change" });
  assert.equal(document.activeElement, note);
  const send = screen.getByRole("button", { name: /^Send/ });
  assert.equal(send.hasAttribute("disabled"), true);
  fireEvent.change(note, { target: { value: "Saves through your handler." } });
  await act(async () => fireEvent.click(send));
  assert.deepEqual(sent, [
    {
      kind: "edit",
      quote: "Saves through your own handler.",
      note: "Saves through your handler.",
    },
  ]);
  assert.ok(screen.getByText("Thanks. We’ll take a look."));
});

test("a report can go without a note, and Cancel closes the card", async () => {
  const sent: SelectionFeedbackSubmission[] = [];
  render(
    <SelectionFeedback onSubmit={(feedback) => void sent.push(feedback)}>
      <p>Outdated sentence.</p>
    </SelectionFeedback>,
  );
  await selectAndWait(screen.getByText("Outdated sentence."));
  fireEvent.click(screen.getByRole("button", { name: "Report" }));
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  assert.equal(screen.queryByRole("dialog"), null);
  assert.equal(sent.length, 0);

  await selectAndWait(screen.getByText("Outdated sentence."));
  fireEvent.click(screen.getByRole("button", { name: "Report" }));
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: /^Send/ })),
  );
  assert.deepEqual(sent, [
    { kind: "report", quote: "Outdated sentence.", note: "" },
  ]);
});

test("the bar is announced, and arrow keys move between its buttons", async () => {
  render(
    <SelectionFeedback>
      <p>Outdated sentence.</p>
    </SelectionFeedback>,
  );
  const status = screen.getByRole("status");
  assert.equal(status.textContent, "");
  await selectAndWait(screen.getByText("Outdated sentence."));
  assert.equal(status.textContent, "Suggest edit or Report");

  const edit = screen.getByRole("button", { name: "Suggest edit" });
  const report = screen.getByRole("button", { name: "Report" });
  edit.focus();
  fireEvent.keyDown(edit, { key: "ArrowRight" });
  assert.equal(document.activeElement, report);
  fireEvent.keyDown(report, { key: "ArrowRight" });
  assert.equal(document.activeElement, edit);
  fireEvent.keyDown(edit, { key: "End" });
  assert.equal(document.activeElement, report);
});

test("the card does not outgrow a narrow wrapper, nor shrink below 18rem", async () => {
  render(
    <SelectionFeedback>
      <p>Outdated sentence.</p>
    </SelectionFeedback>,
  );
  const wrapper = document.querySelector<HTMLElement>(
    '[data-slot="selection-feedback"]',
  )!;
  wrapper.getBoundingClientRect = () =>
    ({ width: 300, top: 0, bottom: 0, left: 0 }) as DOMRect;
  await selectAndWait(screen.getByText("Outdated sentence."));
  fireEvent.click(screen.getByRole("button", { name: "Report" }));
  const card = screen.getByRole("dialog", { name: "Report" });
  assert.equal(card.style.maxWidth, "min(100vw - 1rem, max(18rem, 300px))");
});

test("the bar shows after a triple-click on the last paragraph, which ends past the wrapper", async () => {
  render(
    <>
      <SelectionFeedback>
        <p>First.</p>
        <p>Last paragraph.</p>
      </SelectionFeedback>
      <p>After the wrapper</p>
    </>,
  );
  const wrapper = document.querySelector(
    '[data-slot="selection-feedback"]',
  ) as HTMLElement;
  assert.equal(wrapper.lastElementChild?.textContent, "Last paragraph.");
  const range = document.createRange();
  range.setStart(screen.getByText("Last paragraph.").firstChild!, 0);
  range.setEnd(screen.getByText("After the wrapper"), 0);
  const selection = document.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
  await act(async () => {
    document.dispatchEvent(new Event("selectionchange"));
    await new Promise((resolve) => requestAnimationFrame(resolve));
  });
  screen.getByRole("toolbar", { name: "Feedback on selection" });
});

test("keepInside pulls a panel back over its wrapper; a wider one starts at its edge", () => {
  const bounds = { left: 100, width: 288 };
  assert.equal(keepInside(8, 288, bounds), 100);
  assert.equal(keepInside(300, 200, bounds), 188);
  assert.equal(keepInside(120, 200, bounds), 120);
  assert.equal(keepInside(8, 336, bounds), 100);
});
