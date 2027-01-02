import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import * as React from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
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
  FeedbackOption,
  FeedbackOptions,
  FeedbackScale,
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
      choices: [{ value: 2, label: "Bad", tone: "negative" }],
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

test("the thank-you never eases out of its hidden live region", async () => {
  render(<Widget variant="inline" />);
  fireEvent.click(face("Good"));
  await send();
  const classes = screen.getByRole("status").className.split(" ");
  assert.ok(classes.includes("transition-none"));
});

test("the bar keeps a gap above its footer when no note opens", () => {
  render(<Widget variant="inline" note={{ when: "negative" }} />);
  fireEvent.click(face("Good"));
  const footer = screen
    .getByRole("button", { name: /^Send/ })
    .closest('[data-slot="feedback-footer"]');
  assert.ok(
    footer?.className
      .split(" ")
      .includes(
        "group-data-[note=closed]/feedback:[:not([data-slot=feedback-error])+&]:mt-2",
      ),
  );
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
    {
      value: 2,
      label: "Bad",
      tone: "negative",
      note: "",
      choices: [{ value: 2, label: "Bad", tone: "negative" }],
    },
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
    {
      value: 5,
      label: "Great",
      tone: "positive",
      note: "",
      choices: [{ value: 5, label: "Great", tone: "positive" }],
    },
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
    {
      value: 4,
      label: "Good",
      tone: "positive",
      note: "",
      choices: [{ value: 4, label: "Good", tone: "positive" }],
    },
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
    {
      value: 4,
      label: "4 stars",
      tone: "positive",
      note: "",
      choices: [{ value: 4, label: "4 stars", tone: "positive" }],
    },
  ]);
});

test("a keyboard pick ends the pointer's slide on the choice it leaves", () => {
  const running = new Map<Element, number>();
  const { animate, getAnimations } = Element.prototype;
  Element.prototype.animate = function () {
    running.set(this, 1);
    return {} as Animation;
  };
  Element.prototype.getAnimations = function () {
    const cancel = () => running.delete(this);
    return running.has(this) ? [{ cancel } as unknown as Animation] : [];
  };
  try {
    render(<Picker picker={<FeedbackFaces />} sent={[]} />);
    const pickWithPointer = (name: string) => {
      fireEvent.pointerDown(face(name));
      fireEvent.click(face(name));
    };
    pickWithPointer("Awful");
    pickWithPointer("Bad");
    assert.equal(running.size, 1);

    fireEvent.keyDown(face("Bad"), { key: "ArrowRight" });
    fireEvent.click(face("Okay"));
    assert.equal(running.size, 0);
  } finally {
    Object.assign(Element.prototype, { animate, getAnimations });
  }
});

test("switching thumbs moves the selection and keeps both icons outlined", () => {
  render(<Picker picker={<FeedbackThumbs />} sent={[]} />);

  const yes = screen.getByRole("radio", { name: "Yes" });
  const no = screen.getByRole("radio", { name: "No" });
  const fill = (choice: HTMLElement) =>
    choice.closest("label")?.querySelector("svg")?.getAttribute("fill");

  assert.equal(fill(yes), "none");
  assert.equal(fill(no), "none");

  fireEvent.click(yes);
  assert.equal(screen.getByRole("radio", { checked: true }), yes);
  assert.equal(fill(yes), "none");
  assert.equal(fill(no), "none");

  fireEvent.click(no);
  assert.equal(fill(yes), "none");
  assert.equal(screen.getByRole("radio", { checked: true }), no);
  assert.equal(fill(no), "none");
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
    {
      value: 2,
      label: "No",
      tone: "negative",
      note: "Missing the CSV option",
      choices: [{ value: 2, label: "No", tone: "negative" }],
    },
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
    {
      value: 2,
      label: "Rotten",
      tone: "negative",
      note: "",
      choices: [{ value: 2, label: "Rotten", tone: "negative" }],
    },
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

  fireEvent.click(screen.getByRole("radio", { name: "No" }));
  const word = screen.getByText("Yes").className;
  const emoji = screen.getByText("🍅").className;
  assert.match(word, /\bfont-medium\b/);
  assert.doesNotMatch(word, /\btext-lg\b|\bgrayscale\b/);
  assert.match(emoji, /\btext-lg\b/);
  assert.match(emoji, /\bgrayscale\b/);
});

test("the scale sends a score with its tone, and its labels give way to the note", async () => {
  const sent: FeedbackSubmission[] = [];
  const prompts = {
    negative: "What went wrong?",
    neutral: "What would make it a 10?",
    positive: "What do you love?",
  };
  render(
    <Feedback onSubmit={(feedback) => void sent.push(feedback)}>
      <FeedbackTitle>How likely are you to recommend Acme?</FeedbackTitle>
      <FeedbackScale />
      <FeedbackNote
        placeholder={([choice]) => choice && prompts[choice.tone]}
      />
      <FeedbackFooter>
        <FeedbackSend />
      </FeedbackFooter>
    </Feedback>,
  );

  const scale = screen.getByRole("radiogroup", {
    name: "How likely are you to recommend Acme?",
  });
  assert.equal(scale.querySelectorAll('input[type="radio"]').length, 11);
  assert.ok(screen.getByText("Not likely"));
  assert.ok(screen.getByText("Very likely"));

  const tones = [6, 7, 8, 9].map((score) => {
    fireEvent.click(screen.getByRole("radio", { name: String(score) }));
    return screen.getByRole("textbox").getAttribute("placeholder");
  });
  assert.deepEqual(tones, [
    prompts.negative,
    prompts.neutral,
    prompts.neutral,
    prompts.positive,
  ]);
  assert.equal(screen.queryByText("Not likely"), null);

  fireEvent.click(screen.getByRole("radio", { name: "0" }));
  await send();
  assert.deepEqual(sent, [
    {
      value: 0,
      label: "0",
      tone: "negative",
      note: "",
      choices: [{ value: 0, label: "0", tone: "negative" }],
    },
  ]);
});

const REASONS = (
  <>
    <FeedbackOption
      value="too-expensive"
      notePlaceholder="What would make it worth the price?"
    >
      Too expensive
    </FeedbackOption>
    <FeedbackOption value="not-working" notePlaceholder="What didn’t work?">
      Something didn’t work
    </FeedbackOption>
    <FeedbackOption value="other">Other</FeedbackOption>
  </>
);

function Reasons({
  multiple,
  placeholder,
  sent,
}: {
  multiple?: boolean;
  placeholder?: string;
  sent: FeedbackSubmission[];
}) {
  return (
    <Feedback onSubmit={(feedback) => void sent.push(feedback)}>
      <FeedbackTitle>Why are you leaving?</FeedbackTitle>
      {multiple ? (
        <FeedbackOptions multiple>{REASONS}</FeedbackOptions>
      ) : (
        <FeedbackOptions>{REASONS}</FeedbackOptions>
      )}
      <FeedbackNote placeholder={placeholder} />
      <FeedbackFooter>
        <FeedbackCancel />
        <FeedbackSend />
      </FeedbackFooter>
    </Feedback>
  );
}

const prompt = () => screen.getByRole("textbox").getAttribute("placeholder");

test("one option sends its string value, and the note asks that option's question", async () => {
  const sent: FeedbackSubmission[] = [];
  render(<Reasons placeholder="Tell us more (optional)" sent={sent} />);

  assert.ok(screen.getByRole("radiogroup", { name: "Why are you leaving?" }));
  fireEvent.click(screen.getByRole("radio", { name: "Too expensive" }));
  assert.equal(prompt(), "What would make it worth the price?");
  fireEvent.click(screen.getByRole("radio", { name: "Other" }));
  assert.equal(prompt(), "Tell us more (optional)");

  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "Moving teams" },
  });
  await send();
  assert.deepEqual(sent, [
    {
      value: "other",
      label: "Other",
      tone: "neutral",
      note: "Moving teams",
      choices: [{ value: "other", label: "Other", tone: "neutral" }],
    },
  ]);
});

test("multiple options send every pick in order, under one shared prompt", async () => {
  const sent: FeedbackSubmission[] = [];
  render(<Reasons multiple sent={sent} />);
  const box = (name: string) => screen.getByRole("checkbox", { name });

  assert.equal(screen.queryByRole("radiogroup"), null);
  fireEvent.click(box("Something didn’t work"));
  assert.equal(prompt(), "What didn’t work?");
  fireEvent.click(box("Too expensive"));
  assert.equal(prompt(), "Anything else? (optional)");
  fireEvent.click(box("Something didn’t work"));
  assert.equal(prompt(), "What would make it worth the price?");
  fireEvent.click(box("Something didn’t work"));

  await send();
  assert.deepEqual(sent, [
    {
      value: "too-expensive",
      label: "Too expensive",
      tone: "neutral",
      note: "",
      choices: [
        { value: "too-expensive", label: "Too expensive", tone: "neutral" },
        {
          value: "not-working",
          label: "Something didn’t work",
          tone: "neutral",
        },
      ],
    },
  ]);
});

test("a host placeholder replaces the shared prompt for several picks", () => {
  render(<Reasons multiple placeholder="Say more" sent={[]} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Too expensive" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Other" }));
  assert.equal(prompt(), "Say more");
});

test("Cancel clears every pick and returns focus to the first option", () => {
  render(<Reasons multiple sent={[]} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Too expensive" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Other" }));
  act(() => {
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  });
  const boxes = screen.getAllByRole("checkbox") as HTMLInputElement[];
  assert.deepEqual(
    boxes.map((each) => each.checked),
    [false, false, false],
  );
  assert.equal(document.activeElement, boxes[0]);
});

test("multiple options alone submit every ticked value with a native form", () => {
  let submitted: FormData | undefined;
  render(
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submitted = new FormData(event.currentTarget);
      }}
    >
      <FeedbackOptions multiple name="reasons" aria-label="Reasons">
        {REASONS}
      </FeedbackOptions>
      <button type="submit">Save</button>
    </form>,
  );
  fireEvent.click(screen.getByRole("checkbox", { name: "Other" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Too expensive" }));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  assert.deepEqual(submitted?.getAll("reasons"), ["too-expensive", "other"]);
});

test("inside a host's form, Enter on a face never submits that form", () => {
  render(
    <form>
      <Feedback>
        <FeedbackTitle>How was Acme?</FeedbackTitle>
        <FeedbackFaces />
      </Feedback>
      <button type="submit">Save settings</button>
    </form>,
  );
  fireEvent.click(face("Good"));

  const proceeds = fireEvent.keyDown(face("Good"), { key: "Enter" });
  assert.equal(proceeds, false, "Enter's default (implicit submit) is stopped");
});

test("an unnamed picker inside Feedback leaves a host's form data alone", () => {
  render(
    <form>
      <Feedback>
        <FeedbackTitle>How was Acme?</FeedbackTitle>
        <FeedbackFaces />
      </Feedback>
      <FeedbackFaces name="experience" aria-label="Your own field" />
    </form>,
  );
  const [inner, own] = screen.getAllByRole("radiogroup");
  // form="" points at no form, so browsers leave these out of the host's
  // FormData. The test DOM doesn't model that, so the attribute is checked.
  for (const input of inner!.querySelectorAll("input"))
    assert.equal(input.getAttribute("form"), "");
  for (const input of own!.querySelectorAll("input"))
    assert.equal(input.getAttribute("form"), null);
});

test("once sent, the group no longer points at the title and description it removed", async () => {
  render(<Widget />);
  const group = screen.getByRole("group", { name: "Please leave feedback" });
  assert.equal(group.getAttribute("aria-describedby") !== null, true);

  fireEvent.click(face("Good"));
  await send();

  assert.equal(thanks(), "Thanks for the feedback!");
  assert.equal(group.getAttribute("aria-labelledby"), null);
  assert.equal(group.getAttribute("aria-describedby"), null);
});

test("in forced colors, a pick fills with the system highlight and focus draws an outline", () => {
  render(
    <Feedback>
      <FeedbackTitle>Why are you leaving?</FeedbackTitle>
      <FeedbackFaces />
      <FeedbackOptions>
        <FeedbackOption value="price">Too expensive</FeedbackOption>
      </FeedbackOptions>
    </Feedback>,
  );
  for (const input of [
    face("Great"),
    screen.getByRole("radio", { name: "Too expensive" }),
  ]) {
    const classes = input.closest("label")!.className.split(" ");
    assert.ok(
      classes.includes("forced-colors:has-checked:bg-[color:Highlight]"),
    );
    assert.ok(
      classes.includes(
        "forced-colors:has-focus-visible:outline-[color:CanvasText]",
      ),
    );
  }
});

test("the note sets its own border and padding, and typed text takes its own direction", () => {
  render(<Widget note={{ when: "always" }} variant="inline" />);
  const note = screen.getByRole("textbox", { name: "Note" });
  const classes = note.className.split(" ");
  for (const literal of ["border-input", "px-2.5", "py-2"]) {
    assert.ok(classes.includes(literal), literal);
  }
  assert.equal(note.getAttribute("dir"), "auto");
});

test("parts register when server HTML hydrates, so the note and the label appear then", async () => {
  // Parts register in an effect, so the server's HTML has neither; a page read
  // before hydration looks like parts that never register.
  const tree = (
    <React.StrictMode>
      <Feedback defaultValue="error">
        <FeedbackTitle>What were you trying to do?</FeedbackTitle>
        <FeedbackNote when="always" required />
      </Feedback>
    </React.StrictMode>
  );
  const host = document.createElement("div");
  document.body.append(host);
  host.innerHTML = renderToString(tree);
  const root = () => host.querySelector("[data-slot=feedback]");
  assert.equal(host.querySelector("textarea"), null);
  assert.equal(root()?.getAttribute("aria-labelledby"), null);

  // A mismatch makes React render afresh, which would also add both parts.
  const errors: unknown[] = [];
  let reactRoot: ReturnType<typeof hydrateRoot> | undefined;
  try {
    await act(async () => {
      reactRoot = hydrateRoot(host, tree, {
        onRecoverableError: (error) => errors.push(error),
      });
    });
    assert.deepEqual(errors, []);
    assert.ok(host.querySelector("textarea"));
    assert.equal(
      root()?.getAttribute("aria-labelledby"),
      host.querySelector("[data-slot=feedback-title]")?.id,
    );
  } finally {
    await act(async () => reactRoot?.unmount());
    host.remove();
  }
});

test("Send leaves its shadow to the host's button", () => {
  render(<Widget />);
  fireEvent.click(face("Good"));
  const send = screen.getByRole("button", { name: /^Send/ });
  // cn() lets a later shadow class replace the one in the host's button.
  assert.doesNotMatch(send.className, /(?:^|\s)(?:inset-)?shadow-/);
});
