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
  Feedback,
  FeedbackDescription,
  FeedbackError,
  FeedbackChoice,
  FeedbackChoices,
  FeedbackFaces,
  FeedbackStars,
  FeedbackThumbs,
  FeedbackFooter,
  FeedbackNote,
  FeedbackSend,
  FeedbackCancel,
  FeedbackThanks,
  FeedbackTitle,
  useFeedback,
  type FeedbackProps,
  type FeedbackSubmission,
} from "./feedback";

afterEach(cleanup);

function Picker({
  picker,
  sent,
}: {
  picker: React.ReactNode;
  sent: FeedbackSubmission[];
}) {
  return (
    <Feedback onSubmit={(feedback) => void sent.push(feedback)}>
      <FeedbackTitle>Was this helpful?</FeedbackTitle>
      {picker}
      <FeedbackNote when="negative" placeholder="What went wrong?" />
      <FeedbackFooter>
        <FeedbackCancel />
        <FeedbackSend />
      </FeedbackFooter>
      <FeedbackThanks />
    </Feedback>
  );
}

async function send() {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /Send/ }));
  });
}

function Widget({
  note,
  ...props
}: Omit<FeedbackProps, "children"> & {
  note?: React.ComponentProps<typeof FeedbackNote> | false;
}) {
  return (
    <Feedback {...props}>
      <FeedbackTitle>Please leave feedback</FeedbackTitle>
      <FeedbackDescription>We read every note.</FeedbackDescription>
      <FeedbackFaces />
      {note === false ? null : (
        <FeedbackNote placeholder="Tell us more (optional)" {...note} />
      )}
      <FeedbackError />
      <FeedbackFooter>
        <FeedbackCancel />
        <FeedbackSend />
      </FeedbackFooter>
      <FeedbackThanks />
    </Feedback>
  );
}

const face = (name: string) => screen.getByRole("radio", { name });
const thanks = () => screen.getByRole("status").textContent;
const activeLabel = () =>
  document.querySelector('[data-slot="feedback-send"] [data-active="true"]')
    ?.textContent;

test("a pick opens the note, and Send delivers the face and the note", async () => {
  const sent: FeedbackSubmission[] = [];
  render(<Widget onSubmit={(feedback) => void sent.push(feedback)} />);

  assert.ok(screen.getByRole("radiogroup", { name: "Please leave feedback" }));
  assert.equal(screen.queryByRole("textbox"), null);

  fireEvent.click(face("Bad"));
  fireEvent.change(screen.getByRole("textbox", { name: "Note" }), {
    target: { value: "  The export dropped half my rows.  " },
  });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /Send/ }));
  });

  assert.deepEqual(sent, [
    {
      value: 2,
      label: "Bad",
      tone: "negative",
      note: "The export dropped half my rows.",
    },
  ]);
  assert.equal(thanks(), "Thanks for the feedback!");
  assert.equal(screen.queryByRole("radiogroup"), null);
});

test("Cancel undoes the pick without sending, and keeps the draft for the next pick", async () => {
  const sent: FeedbackSubmission[] = [];
  render(<Widget onSubmit={(feedback) => void sent.push(feedback)} />);

  fireEvent.click(face("Bad"));
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "Checkout froze" },
  });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  });

  assert.deepEqual(sent, []);
  assert.equal((face("Bad") as HTMLInputElement).checked, false);
  assert.equal(screen.queryByRole("textbox"), null);
  assert.equal(screen.queryByRole("button", { name: "Cancel" }), null);
  assert.equal(
    document.activeElement,
    face("Awful"),
    "focus returns to the faces",
  );

  fireEvent.click(face("Bad"));
  assert.equal(
    (screen.getByRole("textbox") as HTMLTextAreaElement).value,
    "Checkout froze",
  );
});

test('when="negative" opens the note only after a low pick', () => {
  render(<Widget note={{ when: "negative" }} />);

  fireEvent.click(face("Great"));
  assert.equal(screen.queryByRole("textbox"), null);
  assert.ok(screen.getByRole("button", { name: "Cancel" }));
  assert.ok(screen.getByRole("button", { name: /Send/ }));

  fireEvent.click(face("Awful"));
  assert.ok(screen.getByRole("textbox"));
});

test('when="always" shows the note before any pick', () => {
  render(<Widget note={{ when: "always" }} />);
  assert.ok(screen.getByRole("textbox"));
});

test("a required note keeps Send disabled until there is text", () => {
  render(<Widget note={{ required: true }} />);
  fireEvent.click(face("Bad"));

  const send = screen.getByRole("button", {
    name: /Send/,
  }) as HTMLButtonElement;
  assert.equal(send.disabled, true);

  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Slow" } });
  assert.equal(send.disabled, false);
});

test("a failed send shows the error under the note and retries with Retry", async () => {
  let attempts = 0;
  let finish!: () => void;
  render(
    <Widget
      onSubmit={() => {
        attempts += 1;
        if (attempts === 1) return Promise.reject(new Error("503"));
        return new Promise<void>((resolve) => {
          finish = resolve;
        });
      }}
    />,
  );

  fireEvent.click(face("Bad"));
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /Send/ }));
  });

  const alert = screen.getByRole("alert");
  assert.equal(alert.textContent, "Couldn’t send.");
  const note = screen.getByRole("textbox");
  assert.equal(note.getAttribute("aria-describedby"), alert.id);
  assert.equal(
    note.parentElement?.nextElementSibling?.getAttribute("data-slot"),
    "feedback-error",
    "the error sits right under the note",
  );
  assert.equal(activeLabel(), "Retry");

  act(() => {
    fireEvent.click(screen.getByRole("button", { name: /Retry/ }));
  });
  assert.equal(activeLabel(), "Sending");
  assert.equal(screen.queryByRole("alert"), null);

  await act(async () => finish());
  assert.equal(attempts, 2);
  assert.equal(thanks(), "Thanks for the feedback!");
});

test("Send keeps every label mounted so its width never changes", () => {
  render(<Widget />);
  fireEvent.click(face("Okay"));
  const labels = [
    ...document.querySelectorAll('[data-slot="feedback-send"] > span'),
  ].map((span) => [span.textContent, span.getAttribute("data-active")]);
  assert.deepEqual(labels, [
    ["Send", "true"],
    ["Sending", "false"],
    ["Retry", "false"],
  ]);
});

test("Send's spinner turns only while sending", () => {
  render(<Widget onSubmit={() => new Promise<void>(() => {})} />);
  fireEvent.click(face("Okay"));
  const spinning = () =>
    document
      .querySelector('[data-slot="feedback-send"] svg')
      ?.classList.contains("animate-spin");
  assert.equal(spinning(), false);
  act(() => {
    fireEvent.click(screen.getByRole("button", { name: /Send/ }));
  });
  assert.equal(spinning(), true);
});

test("an error function receives what onSubmit threw", async () => {
  render(
    <Feedback onSubmit={() => Promise.reject(new Error("Offline"))}>
      <FeedbackFaces />
      <FeedbackError>
        {(error) => `Couldn’t send: ${(error as Error).message}`}
      </FeedbackError>
      <FeedbackFooter>
        <FeedbackSend />
      </FeedbackFooter>
    </Feedback>,
  );
  fireEvent.click(face("Good"));
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /Send/ }));
  });
  assert.equal(screen.getByRole("alert").textContent, "Couldn’t send: Offline");
});

test("submitOnPick sends a click at once but not an arrow key until Enter", async () => {
  const sent: FeedbackSubmission[] = [];
  render(
    <Feedback submitOnPick onSubmit={(feedback) => void sent.push(feedback)}>
      <FeedbackTitle>Rate this answer</FeedbackTitle>
      <FeedbackFaces />
      <FeedbackFooter>
        <FeedbackSend />
      </FeedbackFooter>
      <FeedbackThanks />
    </Feedback>,
  );

  assert.equal(screen.queryByRole("button", { name: /Send/ }), null);
  const group = screen.getByRole("radiogroup");
  fireEvent.keyDown(group, { key: "ArrowRight" });
  fireEvent.click(face("Bad"));
  assert.deepEqual(sent, []);

  await act(async () => {
    fireEvent.keyDown(group, { key: "Enter" });
  });
  assert.deepEqual(sent, [
    { value: 2, label: "Bad", tone: "negative", note: "" },
  ]);
  assert.equal(thanks(), "Thanks for the feedback!");
});

test("inline never shows the description", () => {
  render(<Widget variant="inline" />);
  assert.ok(screen.getByText("Please leave feedback"));
  assert.equal(screen.queryByText("We read every note."), null);
  const root = document.querySelector('[data-slot="feedback"]');
  assert.equal(root?.getAttribute("data-variant"), "inline");
  assert.equal(root?.getAttribute("aria-describedby"), null);
});

test("without onSubmit the widget finishes locally", async () => {
  const info = console.info;
  const logged: unknown[][] = [];
  console.info = (...args: unknown[]) => void logged.push(args);
  try {
    render(<Widget />);
    fireEvent.click(face("Great"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Send/ }));
    });
  } finally {
    console.info = info;
  }
  assert.equal(thanks(), "Thanks for the feedback!");
  assert.match(String(logged[0]?.[0]), /No onSubmit/);
});

test('variant="emoji" draws emoji faces, and Face children replace any face', () => {
  render(
    <>
      <FeedbackFaces variant="emoji" aria-label="Emoji" />
      <FeedbackFaces aria-label="Custom">
        <FeedbackChoice value={1} label="Broken">
          🔥
        </FeedbackChoice>
        <FeedbackChoice value={2} label="Fine" />
      </FeedbackFaces>
    </>,
  );
  const emoji = screen.getByRole("radiogroup", { name: "Emoji" });
  assert.equal(emoji.textContent, "😠🙁😐🙂😄");
  assert.equal(face("Broken").parentElement?.textContent, "🔥");
  assert.ok(face("Fine").parentElement?.querySelector("svg"));
});

test("the faces alone submit with a native form", () => {
  let submitted: FormData | undefined;
  render(
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submitted = new FormData(event.currentTarget);
      }}
    >
      <FeedbackFaces name="experience" aria-label="How was Acme?" />
      <button type="submit">Save</button>
    </form>,
  );

  fireEvent.click(face("Good"));
  assert.equal((face("Good") as HTMLInputElement).checked, true);
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  assert.equal(submitted?.get("experience"), "4");
});

test("a disabled widget locks Send and Cancel and never sends", async () => {
  const sent: FeedbackSubmission[] = [];
  const onSubmit = (feedback: FeedbackSubmission) => void sent.push(feedback);
  const view = render(<Widget onSubmit={onSubmit} />);
  fireEvent.click(face("Bad"));
  view.rerender(<Widget onSubmit={onSubmit} disabled />);

  const cancel = screen.getByRole("button", {
    name: "Cancel",
  }) as HTMLButtonElement;
  const send = screen.getByRole("button", {
    name: /Send/,
  }) as HTMLButtonElement;
  assert.equal(cancel.disabled, true);
  assert.equal(send.disabled, true);
  await act(async () => {
    fireEvent.click(send);
  });
  assert.deepEqual(sent, []);
});

test("a note hidden by a later happy pick is not sent", async () => {
  const sent: FeedbackSubmission[] = [];
  render(
    <Widget
      note={{ when: "negative" }}
      onSubmit={(feedback) => void sent.push(feedback)}
    />,
  );
  fireEvent.click(face("Bad"));
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "Draft I gave up on" },
  });
  fireEvent.click(face("Great"));
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /Send/ }));
  });
  assert.deepEqual(sent, [
    { value: 5, label: "Great", tone: "positive", note: "" },
  ]);
});

test("keyboard focus stays on Send while sending, then moves to the thank-you", async () => {
  let fail!: (error: Error) => void;
  let finish!: () => void;
  let attempt = 0;
  render(
    <Widget
      onSubmit={() =>
        new Promise<void>((resolve, reject) => {
          attempt += 1;
          if (attempt === 1) fail = reject;
          else finish = resolve;
        })
      }
    />,
  );
  fireEvent.click(face("Good"));
  const send = screen.getByRole("button", { name: /Send/ });
  act(() => send.focus());
  act(() => {
    fireEvent.click(send);
  });
  assert.equal(send.getAttribute("aria-disabled"), "true");
  assert.equal(document.activeElement, send);

  await act(async () => fail(new Error("offline")));
  assert.equal(document.activeElement, send, "focus is ready for Retry");

  act(() => {
    fireEvent.click(send);
  });
  await act(async () => finish());
  assert.equal(document.activeElement, screen.getByRole("status"));
});

test("Cancel pressed while sending changes nothing and keeps focus for the thank-you", async () => {
  const sent: FeedbackSubmission[] = [];
  let finish!: () => void;
  render(
    <Widget
      onSubmit={(feedback) =>
        new Promise<void>((resolve) => {
          sent.push(feedback);
          finish = resolve;
        })
      }
    />,
  );
  fireEvent.click(face("Good"));
  const send = screen.getByRole("button", { name: /Send/ });
  act(() => send.focus());
  act(() => {
    fireEvent.click(send);
  });
  const cancel = screen.getByRole("button", { name: "Cancel" });
  assert.equal(cancel.getAttribute("aria-disabled"), "true");
  act(() => cancel.focus());
  assert.equal(document.activeElement, cancel);
  act(() => {
    fireEvent.click(cancel);
  });
  assert.equal((face("Good") as HTMLInputElement).checked, true);

  await act(async () => finish());
  assert.deepEqual(sent, [
    { value: 4, label: "Good", tone: "positive", note: "" },
  ]);
  assert.equal(document.activeElement, screen.getByRole("status"));
});

test("a part that takes focus while fading in shows at full strength", () => {
  render(<Widget />);
  fireEvent.click(face("Good"));
  const field = screen
    .getByRole("textbox", { name: "Note" })
    .closest('[data-slot="feedback-note-field"]');
  assert.match(
    field?.className ?? "",
    /(^|\s)has-focus-visible:animate-none(\s|$)/,
  );
});

test("the thank-you leaves focus alone when it moved outside while sending", async () => {
  let finish!: () => void;
  render(
    <>
      <button type="button">Keep reading</button>
      <Widget
        onSubmit={() =>
          new Promise<void>((resolve) => {
            finish = resolve;
          })
        }
      />
    </>,
  );
  fireEvent.click(face("Good"));
  const send = screen.getByRole("button", { name: /Send/ });
  act(() => send.focus());
  act(() => {
    fireEvent.click(send);
  });
  const outside = screen.getByRole("button", { name: "Keep reading" });
  act(() => outside.focus());
  await act(async () => finish());
  assert.equal(document.activeElement, outside);
});

test("the thank-you fills a live region that was waiting before the send", async () => {
  render(<Widget onSubmit={() => {}} />);
  const region = screen.getByRole("status");
  assert.equal(region.textContent, "");

  fireEvent.click(face("Great"));
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /Send/ }));
  });
  assert.equal(screen.getByRole("status"), region);
  assert.equal(region.textContent, "Thanks for the feedback!");
});

test("a form reset clears a pick made on the faces alone, even after a re-render", () => {
  const view = render(
    <form>
      <FeedbackFaces name="experience" aria-label="How was Acme?" />
    </form>,
  );
  fireEvent.click(face("Good"));
  assert.equal((face("Good") as HTMLInputElement).checked, true);
  act(() => {
    (document.querySelector("form") as HTMLFormElement).reset();
  });
  view.rerender(
    <form>
      <FeedbackFaces name="experience" aria-label="How was Acme overall?" />
    </form>,
  );
  assert.equal((face("Good") as HTMLInputElement).checked, false);
});

test("a reply that lands after reset does not bring the old send back", async () => {
  let finish!: () => void;
  function ResetButton() {
    const { reset } = useFeedback();
    return (
      <button type="button" onClick={reset}>
        Start over
      </button>
    );
  }
  render(
    <Feedback
      onSubmit={() =>
        new Promise<void>((resolve) => {
          finish = resolve;
        })
      }
    >
      <FeedbackFaces aria-label="Rate" />
      <FeedbackFooter>
        <FeedbackSend />
      </FeedbackFooter>
      <FeedbackThanks />
      <ResetButton />
    </Feedback>,
  );
  fireEvent.click(face("Good"));
  act(() => {
    fireEvent.click(screen.getByRole("button", { name: /Send/ }));
  });
  fireEvent.click(screen.getByRole("button", { name: "Start over" }));
  await act(async () => finish());

  const root = document.querySelector('[data-slot="feedback"]');
  assert.equal(root?.getAttribute("data-state"), "idle");
  assert.equal(thanks(), "");
});

test("Cancel and Send placed outside the footer leave once feedback is sent", async () => {
  render(
    <Feedback>
      <FeedbackFaces aria-label="Rate" />
      <FeedbackCancel />
      <FeedbackSend />
      <FeedbackThanks />
    </Feedback>,
  );
  fireEvent.click(face("Good"));
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /Send/ }));
  });
  assert.equal(thanks(), "Thanks for the feedback!");
  assert.equal(screen.queryByRole("button", { name: "Cancel" }), null);
  assert.equal(screen.queryByRole("button", { name: /Send/ }), null);
});

test("the sent card keeps the height it had, so the page does not jump", async () => {
  const measure = HTMLElement.prototype.getBoundingClientRect;
  HTMLElement.prototype.getBoundingClientRect = function () {
    return { ...measure.call(this), height: 240 };
  };
  try {
    render(<Widget onSubmit={() => {}} />);
    fireEvent.click(face("Bad"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Send/ }));
    });
  } finally {
    HTMLElement.prototype.getBoundingClientRect = measure;
  }
  const card = screen
    .getByRole("status")
    .closest<HTMLElement>('[data-slot="feedback"]');
  assert.equal(card?.style.minHeight, "240px");
});

test("stars fill every star up to the pick and send its label and tone", async () => {
  const sent: FeedbackSubmission[] = [];
  render(<Picker picker={<FeedbackStars />} sent={sent} />);

  fireEvent.click(screen.getByRole("radio", { name: "4 stars" }));
  const filled = Array.from(
    document.querySelectorAll('[data-slot="feedback-choice"]'),
    (choice) => choice.hasAttribute("data-filled"),
  );
  assert.deepEqual(filled, [true, true, true, true, false]);
  assert.equal(screen.queryByRole("textbox"), null);
  await send();

  assert.deepEqual(sent, [
    { value: 4, label: "4 stars", tone: "positive", note: "" },
  ]);
});

test("thumbs down opens a negative note and sends No", async () => {
  const sent: FeedbackSubmission[] = [];
  render(<Picker picker={<FeedbackThumbs />} sent={sent} />);

  fireEvent.click(screen.getByRole("radio", { name: "No" }));
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "Missing the CSV option" },
  });
  await send();

  assert.deepEqual(sent, [
    { value: 2, label: "No", tone: "negative", note: "Missing the CSV option" },
  ]);
});

test("your own choices take any glyph, and their tone decides the note", async () => {
  const sent: FeedbackSubmission[] = [];
  render(
    <Picker
      sent={sent}
      picker={
        <FeedbackChoices>
          <FeedbackChoice value={1} label="Fresh" tone="positive">
            🍌
          </FeedbackChoice>
          <FeedbackChoice value={2} label="Rotten" tone="negative">
            🍅
          </FeedbackChoice>
        </FeedbackChoices>
      }
    />,
  );

  assert.ok(screen.getByRole("radio", { name: "Rotten" }));
  assert.ok(screen.getByText("🍅"));
  fireEvent.click(screen.getByRole("radio", { name: "Fresh" }));
  assert.equal(screen.queryByRole("textbox"), null);
  fireEvent.click(screen.getByRole("radio", { name: "Rotten" }));
  assert.ok(screen.getByRole("textbox"));
  await send();

  assert.deepEqual(sent, [
    { value: 2, label: "Rotten", tone: "negative", note: "" },
  ]);
});

test("word glyphs read as labels, while emoji glyphs grow and stay grey until picked", () => {
  render(
    <Picker
      sent={[]}
      picker={
        <FeedbackThumbs>
          <FeedbackChoice value={1}>Yes</FeedbackChoice>
          <FeedbackChoice value={2}>🍅</FeedbackChoice>
        </FeedbackThumbs>
      }
    />,
  );

  const word = screen.getByText("Yes").className;
  const emoji = screen.getByText("🍅").className;
  assert.match(word, /\bfont-medium\b/);
  assert.doesNotMatch(word, /\btext-lg\b|\bgrayscale\b/);
  assert.match(emoji, /\btext-lg\b/);
  assert.match(emoji, /\bgrayscale\b/);
});

// A phone-width screen, for the drawer tests. Only the widget's own query
// matches, so a changed breakpoint fails them.
const realMatchMedia = window.matchMedia;
afterEach(() => {
  window.matchMedia = realMatchMedia;
});
function emulatePhone() {
  window.matchMedia = ((query: string) => ({
    matches: query === "(max-width: 767px)",
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
}

function DrawerWidget(
  props: Partial<FeedbackProps> & { sent?: FeedbackSubmission[] },
) {
  const { sent = [], ...rest } = props;
  return (
    <Feedback onSubmit={(feedback) => void sent.push(feedback)} {...rest}>
      <FeedbackTitle>How was this page?</FeedbackTitle>
      <FeedbackDescription>We read every note.</FeedbackDescription>
      <FeedbackFaces />
      <FeedbackNote placeholder="Tell us more" />
      <FeedbackError />
      <FeedbackFooter>
        <FeedbackCancel />
        <FeedbackSend />
      </FeedbackFooter>
      <FeedbackThanks />
    </Feedback>
  );
}

test("in the drawer, a pick opens a dialog named by the title that holds the note and Send", async () => {
  emulatePhone();
  const sent: FeedbackSubmission[] = [];
  render(<DrawerWidget sent={sent} />);
  assert.equal(screen.queryByRole("dialog"), null);

  fireEvent.click(screen.getByRole("radio", { name: "Bad" }));
  const dialog = await screen.findByRole("dialog", {
    name: "How was this page?",
  });
  assert.equal(dialog.getAttribute("aria-describedby") !== null, true);
  // The page keeps only the question and the choices.
  const page = document.querySelector<HTMLElement>('[data-slot="feedback"]')!;
  assert.equal(page.querySelector('[data-slot="feedback-note"]'), null);
  assert.equal(page.querySelector('[data-slot="feedback-send"]'), null);
  assert.equal(page.dataset.expanded, "false");

  const note = dialog.querySelector("textarea")!;
  fireEvent.change(note, { target: { value: "Too long" } });
  await act(async () => {
    fireEvent.click(
      dialog.querySelector<HTMLButtonElement>('[data-slot="feedback-send"]')!,
    );
  });
  assert.deepEqual(sent, [
    { value: 2, label: "Bad", tone: "negative", note: "Too long" },
  ]);
  // The thank-you shows in the drawer, and waits on the page for it to close.
  assert.ok(dialog.querySelector('[data-slot="feedback-thanks"]'));
  assert.ok(page.querySelector('[data-slot="feedback-thanks"]'));
});

test("closing the drawer undoes the pick without sending", async () => {
  emulatePhone();
  const sent: FeedbackSubmission[] = [];
  render(<DrawerWidget sent={sent} />);
  fireEvent.click(screen.getByRole("radio", { name: "Great" }));
  const dialog = await screen.findByRole("dialog");
  fireEvent.keyDown(dialog, { key: "Escape" });
  await act(async () => {});
  const page = document.querySelector<HTMLElement>('[data-slot="feedback"]')!;
  assert.equal(page.dataset.state, "idle");
  assert.deepEqual(sent, []);
});

test("a default value leaves the drawer shut until someone picks", () => {
  emulatePhone();
  render(<DrawerWidget defaultValue={4} />);
  assert.equal(screen.queryByRole("dialog"), null);
});

test("submitOnPick sends in place and never opens the drawer", async () => {
  emulatePhone();
  const sent: FeedbackSubmission[] = [];
  render(<DrawerWidget sent={sent} submitOnPick />);
  await act(async () => {
    fireEvent.click(screen.getByRole("radio", { name: "Good" }));
  });
  assert.equal(screen.queryByRole("dialog"), null);
  assert.equal(sent.length, 1);
});

test("tablets and desktops keep the note in place, and drawer={false} does on phones", () => {
  const { unmount } = render(<DrawerWidget />);
  fireEvent.click(screen.getByRole("radio", { name: "Bad" }));
  assert.equal(screen.queryByRole("dialog"), null);
  assert.ok(screen.getByRole("textbox", { name: "Note" }));
  unmount();

  emulatePhone();
  render(<DrawerWidget drawer={false} />);
  fireEvent.click(screen.getByRole("radio", { name: "Bad" }));
  assert.equal(screen.queryByRole("dialog"), null);
  assert.ok(screen.getByRole("textbox", { name: "Note" }));
});
