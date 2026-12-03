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
  EmojiFeedback,
  EmojiFeedbackDescription,
  EmojiFeedbackError,
  EmojiFeedbackFace,
  EmojiFeedbackFaces,
  EmojiFeedbackFooter,
  EmojiFeedbackNote,
  EmojiFeedbackSend,
  EmojiFeedbackSkip,
  EmojiFeedbackThanks,
  EmojiFeedbackTitle,
  type EmojiFeedbackProps,
  type EmojiFeedbackSubmission,
} from "./index";

afterEach(cleanup);

function Widget({
  note,
  ...props
}: Omit<EmojiFeedbackProps, "children"> & {
  note?: React.ComponentProps<typeof EmojiFeedbackNote> | false;
}) {
  return (
    <EmojiFeedback {...props}>
      <EmojiFeedbackTitle>Please leave feedback</EmojiFeedbackTitle>
      <EmojiFeedbackDescription>We read every note.</EmojiFeedbackDescription>
      <EmojiFeedbackFaces />
      {note === false ? null : (
        <EmojiFeedbackNote placeholder="Tell us more (optional)" {...note} />
      )}
      <EmojiFeedbackError />
      <EmojiFeedbackFooter>
        <EmojiFeedbackSkip />
        <EmojiFeedbackSend />
      </EmojiFeedbackFooter>
      <EmojiFeedbackThanks />
    </EmojiFeedback>
  );
}

const face = (name: string) => screen.getByRole("radio", { name });
const activeLabel = () =>
  document.querySelector(
    '[data-slot="emoji-feedback-send"] [data-active="true"]',
  )?.textContent;

test("a pick opens the note, and Send delivers the face and the note", async () => {
  const sent: EmojiFeedbackSubmission[] = [];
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
    { rating: 2, note: "The export dropped half my rows." },
  ]);
  assert.equal(
    screen.getByRole("status").textContent,
    "Thanks for the feedback!",
  );
  assert.equal(screen.queryByRole("radiogroup"), null);
});

test("Skip sends the face without the note", async () => {
  const sent: EmojiFeedbackSubmission[] = [];
  render(<Widget onSubmit={(feedback) => void sent.push(feedback)} />);

  fireEvent.click(face("Good"));
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Draft" } });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
  });

  assert.deepEqual(sent, [{ rating: 4, note: "" }]);
});

test('when="negative" opens the note only after a low pick, and hides Skip otherwise', () => {
  render(<Widget note={{ when: "negative" }} />);

  fireEvent.click(face("Great"));
  assert.equal(screen.queryByRole("textbox"), null);
  assert.equal(screen.queryByRole("button", { name: "Skip" }), null);
  assert.ok(screen.getByRole("button", { name: /Send/ }));

  fireEvent.click(face("Awful"));
  assert.ok(screen.getByRole("textbox"));
  assert.ok(screen.getByRole("button", { name: "Skip" }));
});

test('when="always" shows the note before any pick', () => {
  render(<Widget note={{ when: "always" }} />);
  assert.ok(screen.getByRole("textbox"));
});

test("a required note keeps Send disabled until there is text, but Skip still works", () => {
  render(<Widget note={{ required: true }} />);
  fireEvent.click(face("Bad"));

  const send = screen.getByRole("button", {
    name: /Send/,
  }) as HTMLButtonElement;
  assert.equal(send.disabled, true);
  assert.equal(
    (screen.getByRole("button", { name: "Skip" }) as HTMLButtonElement)
      .disabled,
    false,
  );

  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Slow" } });
  assert.equal(send.disabled, false);
});

test("a failed send shows the error under the note and retries with Try again", async () => {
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
    "emoji-feedback-error",
    "the error sits right under the note",
  );
  assert.equal(activeLabel(), "Try again");

  act(() => {
    fireEvent.click(screen.getByRole("button", { name: /Try again/ }));
  });
  assert.equal(activeLabel(), "Sending");
  assert.equal(screen.queryByRole("alert"), null);

  await act(async () => finish());
  assert.equal(attempts, 2);
  assert.ok(screen.getByRole("status"));
});

test("Send keeps every label mounted so its width never changes", () => {
  render(<Widget />);
  fireEvent.click(face("Okay"));
  const labels = [
    ...document.querySelectorAll('[data-slot="emoji-feedback-send"] > span'),
  ].map((span) => [span.textContent, span.getAttribute("data-active")]);
  assert.deepEqual(labels, [
    ["Send", "true"],
    ["Sending", "false"],
    ["Try again", "false"],
  ]);
});

test("an error function receives what onSubmit threw", async () => {
  render(
    <EmojiFeedback onSubmit={() => Promise.reject(new Error("Offline"))}>
      <EmojiFeedbackFaces />
      <EmojiFeedbackError>
        {(error) => `Couldn’t send: ${(error as Error).message}`}
      </EmojiFeedbackError>
      <EmojiFeedbackFooter>
        <EmojiFeedbackSend />
      </EmojiFeedbackFooter>
    </EmojiFeedback>,
  );
  fireEvent.click(face("Good"));
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /Send/ }));
  });
  assert.equal(screen.getByRole("alert").textContent, "Couldn’t send: Offline");
});

test("submitOnPick sends a click at once but not an arrow key until Enter", async () => {
  const sent: EmojiFeedbackSubmission[] = [];
  render(
    <EmojiFeedback
      submitOnPick
      onSubmit={(feedback) => void sent.push(feedback)}
    >
      <EmojiFeedbackTitle>Rate this answer</EmojiFeedbackTitle>
      <EmojiFeedbackFaces />
      <EmojiFeedbackFooter>
        <EmojiFeedbackSend />
      </EmojiFeedbackFooter>
      <EmojiFeedbackThanks />
    </EmojiFeedback>,
  );

  assert.equal(screen.queryByRole("button", { name: /Send/ }), null);
  const group = screen.getByRole("radiogroup");
  fireEvent.keyDown(group, { key: "ArrowRight" });
  fireEvent.click(face("Bad"));
  assert.deepEqual(sent, []);

  await act(async () => {
    fireEvent.keyDown(group, { key: "Enter" });
  });
  assert.deepEqual(sent, [{ rating: 2, note: "" }]);
  assert.ok(screen.getByRole("status"));
});

test("inline never shows the description", () => {
  render(<Widget variant="inline" />);
  assert.ok(screen.getByText("Please leave feedback"));
  assert.equal(screen.queryByText("We read every note."), null);
  const root = document.querySelector('[data-slot="emoji-feedback"]');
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
  assert.ok(screen.getByRole("status"));
  assert.match(String(logged[0]?.[0]), /No onSubmit/);
});

test('variant="emoji" draws emoji faces, and Face children replace any face', () => {
  render(
    <>
      <EmojiFeedbackFaces variant="emoji" aria-label="Emoji" />
      <EmojiFeedbackFaces aria-label="Custom">
        <EmojiFeedbackFace value={1} label="Broken">
          🔥
        </EmojiFeedbackFace>
        <EmojiFeedbackFace value={2} label="Fine" />
      </EmojiFeedbackFaces>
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
      <EmojiFeedbackFaces name="experience" aria-label="How was Acme?" />
      <button type="submit">Save</button>
    </form>,
  );

  fireEvent.click(face("Good"));
  assert.equal((face("Good") as HTMLInputElement).checked, true);
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  assert.equal(submitted?.get("experience"), "4");
});
