import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import {
  EmojiFeedback,
  FeedbackFooter,
  FeedbackRating,
  FeedbackWidget,
  LikeDislike,
  NpsScore,
  StarRating,
  useFeedbackContext,
  type WidgetPayload,
} from "./index";

// Any thank-you a rating can finish with.
const THANKS =
  /^(Thanks for the feedback!|Thanks, we'll look into it\.|Glad it worked!)$/;

afterEach(cleanup);

const ratings = [
  {
    name: "emoji",
    Widget: EmojiFeedback,
    negative: "Sad (2 of 5)",
    positive: "Neutral (3 of 5)",
    value: 2,
    positiveValue: 3,
    widgetType: "emoji",
    layout: "stacked",
  },
  {
    name: "thumbs",
    Widget: LikeDislike,
    negative: "No",
    positive: "Yes",
    value: 0,
    positiveValue: 1,
    widgetType: "thumbs",
    layout: "inline",
  },
  {
    name: "stars",
    Widget: StarRating,
    negative: "Rate 2 stars",
    positive: "Rate 3 stars",
    value: 2,
    positiveValue: 3,
    widgetType: "star",
    layout: "stacked",
  },
] as const;

for (const rating of ratings) {
  test(`${rating.name} asks why after a negative pick and sends the optional text`, async () => {
    const payloads: WidgetPayload[] = [];
    render(
      <rating.Widget
        layout={rating.layout}
        location="/checkout"
        submit={async (payload) => {
          payloads.push(payload);
        }}
      />,
    );
    assert.equal(screen.queryByRole("textbox"), null);
    fireEvent.click(screen.getByRole("button", { name: rating.negative }));
    assert.deepEqual(payloads, []);
    const input = screen.getByRole("textbox", { name: "Additional feedback" });
    assert.equal(input.getAttribute("placeholder"), "What went wrong?");
    assert.ok(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.change(input, { target: { value: "Checkout failed" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await screen.findByText(THANKS);
    assert.deepEqual(payloads, [
      {
        location: "/checkout",
        widgetType: rating.widgetType,
        value: rating.value,
        text: "Checkout failed",
      },
    ]);
    assert.equal(screen.queryByRole("textbox"), null);
  });

  test(`${rating.name} waits for Send after a pick that needs no note`, async () => {
    const payloads: WidgetPayload[] = [];
    render(
      <rating.Widget
        submit={async (payload) => {
          payloads.push(payload);
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: rating.positive }));
    assert.equal(screen.queryByRole("textbox"), null);
    assert.deepEqual(payloads, [], "the pick alone sends nothing");
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await screen.findByText(THANKS);
    assert.deepEqual(payloads, [
      {
        location: "/",
        widgetType: rating.widgetType,
        value: rating.positiveValue,
      },
    ]);
    assert.equal(screen.queryByRole("button", { name: "Send" }), null);
  });
}

test("the card confirms a pick that needs no note with Cancel and Send", () => {
  const payloads: WidgetPayload[] = [];
  render(
    <EmojiFeedback
      submit={async (payload) => {
        payloads.push(payload);
      }}
    />,
  );
  const happy = screen.getByRole("button", { name: "Happy (4 of 5)" });
  act(() => happy.focus());
  fireEvent.click(happy);
  assert.equal(happy.getAttribute("aria-pressed"), "true");
  assert.equal(screen.queryByRole("textbox"), null);
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  assert.equal(happy.getAttribute("aria-pressed"), "false");
  assert.equal(screen.queryByRole("button", { name: "Send" }), null);
  assert.deepEqual(payloads, []);
});

test("never follows up even after a negative pick", async () => {
  const payloads: WidgetPayload[] = [];
  render(
    <LikeDislike
      followUp="never"
      submit={async (payload) => {
        payloads.push(payload);
      }}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "No" }));
  await screen.findByText(THANKS);
  assert.equal(screen.queryByRole("textbox"), null);
  assert.deepEqual(payloads, [
    { location: "/", widgetType: "thumbs", value: 0 },
  ]);
});

test("changing a negative draft to a positive pick omits its unsent comment", async () => {
  const payloads: WidgetPayload[] = [];
  render(
    <LikeDislike
      submit={async (payload) => {
        payloads.push(payload);
      }}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "No" }));
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "An abandoned explanation" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Yes" }));
  assert.equal(screen.queryByRole("textbox"), null);
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  await screen.findByText(THANKS);
  assert.deepEqual(payloads, [
    { location: "/", widgetType: "thumbs", value: 1 },
  ]);
});

test("repeated picks that send at once in one tick send only the first payload", async () => {
  const payloads: WidgetPayload[] = [];
  let complete!: () => void;
  const pending = new Promise<void>((resolve) => {
    complete = resolve;
  });
  render(
    <EmojiFeedback
      followUp="never"
      submit={(payload) => {
        payloads.push(payload);
        return pending;
      }}
    />,
  );
  const first = screen.getByRole("button", { name: "Delighted (5 of 5)" });
  const second = screen.getByRole("button", { name: "Happy (4 of 5)" });
  act(() => {
    fireEvent.click(first);
    fireEvent.click(second);
  });
  assert.deepEqual(payloads, [
    { location: "/", widgetType: "emoji", value: 5 },
  ]);
  await act(async () => complete());
  assert.equal(
    screen.getByRole("status").textContent,
    "Thanks for the feedback!Glad it went well.",
  );
});

test("a confirmed pick can retry its retained rating after failure", async () => {
  const payloads: WidgetPayload[] = [];
  let finishRetry!: () => void;
  const retried = new Promise<void>((resolve) => {
    finishRetry = resolve;
  });
  render(
    <NpsScore
      submit={async (payload) => {
        payloads.push(payload);
        if (payloads.length === 1) throw new Error("offline");
        await retried;
      }}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Maybe" }));
  const score = screen.getByRole("button", { name: "Score 7 of 10" });
  fireEvent.click(score);
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  const retry = await screen.findByRole("button", { name: "Try again" });
  assert.equal(score.getAttribute("aria-pressed"), "true");
  assert.equal(screen.queryByRole("textbox"), null);
  act(() => retry.focus());
  fireEvent.click(retry);
  assert.equal(
    document.activeElement,
    screen.getByRole("button", { name: /Sending/ }),
    "the retried row stays mounted, so focus stays on its button",
  );
  await act(async () => finishRetry());
  await screen.findByText(THANKS);
  assert.deepEqual(payloads, [
    { location: "/", widgetType: "nps", value: 7 },
    { location: "/", widgetType: "nps", value: 7 },
  ]);
});

test("an inline pick is confirmed with its check and focuses the thank-you", async () => {
  render(<LikeDislike layout="inline" />);
  assert.equal(screen.queryByRole("button", { name: "Send" }), null);
  const like = screen.getByRole("button", { name: "Yes" });
  act(() => like.focus());
  fireEvent.click(like);
  const send = screen.getByRole("button", { name: "Send" });
  assert.equal(
    screen.queryByRole("button", { name: "Cancel" }),
    null,
    "the bar confirms with one check, not an action strip",
  );
  act(() => send.focus());
  fireEvent.click(send);
  await screen.findByText(THANKS);
  assert.equal(document.activeElement, screen.getByRole("status"));
});

for (const [name, Widget, pick] of [
  ["emoji", EmojiFeedback, "Happy (4 of 5)"],
  ["thumbs", LikeDislike, "Yes"],
  ["stars", StarRating, "Rate 4 stars"],
] as const) {
  test(`the inline ${name} check uses the host's submit label`, () => {
    render(<Widget layout="inline" submitLabel="Enviar" />);
    fireEvent.click(screen.getByRole("button", { name: pick }));
    assert.ok(screen.getByRole("button", { name: "Enviar" }));
  });
}

test("the inline NPS check uses the host's submit label", () => {
  render(<NpsScore layout="inline" submitLabel="Enviar" />);
  fireEvent.click(screen.getByRole("button", { name: "Very likely" }));
  fireEvent.click(screen.getByRole("button", { name: "Score 9 of 10" }));
  assert.ok(screen.getByRole("button", { name: "Enviar" }));
});

test("completion preserves focus moved outside while pending", async () => {
  let complete!: () => void;
  const pending = new Promise<void>((resolve) => {
    complete = resolve;
  });
  render(
    <>
      <button type="button">Continue browsing</button>
      <LikeDislike layout="inline" submit={() => pending} />
    </>,
  );
  const like = screen.getByRole("button", { name: "Yes" });
  act(() => like.focus());
  fireEvent.click(like);
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  const outside = screen.getByRole("button", { name: "Continue browsing" });
  act(() => outside.focus());
  await act(async () => complete());
  assert.equal(screen.getByRole("status").textContent, "Glad it worked!");
  assert.equal(document.activeElement, outside);
});

test("emoji arrows focus an adjacent rating without submitting before activation", async () => {
  const payloads: WidgetPayload[] = [];
  render(
    <EmojiFeedback
      submit={async (payload) => {
        payloads.push(payload);
      }}
    />,
  );
  const first = screen.getByRole("button", { name: "Angry (1 of 5)" });
  const second = screen.getByRole("button", { name: "Sad (2 of 5)" });
  const last = screen.getByRole("button", { name: "Delighted (5 of 5)" });
  act(() => first.focus());
  fireEvent.keyDown(first, { key: "ArrowRight" });
  assert.equal(document.activeElement, second);
  assert.deepEqual(payloads, []);
  fireEvent.keyDown(second, { key: "End" });
  assert.equal(document.activeElement, last);
  fireEvent.click(last);
  assert.deepEqual(payloads, []);
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  await screen.findByText(THANKS);
  assert.deepEqual(payloads, [
    { location: "/", widgetType: "emoji", value: 5 },
  ]);
});

test("the default thank-you remains visible beyond the former dismissal delay", async () => {
  render(
    <FeedbackWidget widgetType="thumbs">
      <FeedbackRating variant="thumbs" />
      <FeedbackFooter />
    </FeedbackWidget>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Yes" }));
  fireEvent.click(screen.getByRole("button", { name: "Submit" }));
  await screen.findByText(THANKS);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 2100));
  });
  assert.equal(
    screen.getByRole("status").textContent,
    "Glad it worked!Thanks for letting us know.",
  );
});

test("NPS zero opens the follow-up and sends its score and text", async () => {
  const payloads: WidgetPayload[] = [];
  render(
    <NpsScore
      location="/account"
      submit={async (payload) => {
        payloads.push(payload);
      }}
    />,
  );
  assert.equal(
    screen.queryByRole("group", { name: "Recommendation score" }),
    null,
    "scores stay hidden until the person answers in words",
  );
  fireEvent.click(screen.getByRole("button", { name: "Not likely" }));
  const scale = screen.getByRole("group", { name: "Recommendation score" });
  assert.deepEqual(
    within(scale)
      .getAllByRole("button")
      .map((button) => button.textContent),
    ["0", "1", "2", "3", "4", "5", "6"],
  );
  fireEvent.click(within(scale).getByRole("button", { name: "Score 0 of 10" }));
  const input = screen.getByPlaceholderText("What would make it better?");
  assert.deepEqual(payloads, []);
  fireEvent.change(input, { target: { value: "A working export" } });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  await screen.findByText(THANKS);
  assert.deepEqual(payloads, [
    {
      location: "/account",
      widgetType: "nps",
      value: 0,
      text: "A working export",
    },
  ]);
});

test("NPS six still asks why and allows an empty comment inline", async () => {
  const payloads: WidgetPayload[] = [];
  render(
    <NpsScore
      layout="inline"
      submit={async (payload) => {
        payloads.push(payload);
      }}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Not likely" }));
  fireEvent.click(screen.getByRole("button", { name: "Score 6 of 10" }));
  assert.ok(screen.getByRole("textbox"));
  assert.deepEqual(payloads, []);
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  await screen.findByText(THANKS);
  assert.deepEqual(payloads, [{ location: "/", widgetType: "nps", value: 6 }]);
});

for (const [band, score] of [
  ["Maybe", 7],
  ["Very likely", 10],
] as const) {
  test(`NPS ${score} sends on Send without a note`, async () => {
    const payloads: WidgetPayload[] = [];
    render(
      <NpsScore
        submit={async (payload) => {
          payloads.push(payload);
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: band }));
    fireEvent.click(
      screen.getByRole("button", { name: `Score ${score} of 10` }),
    );
    assert.equal(screen.queryByRole("textbox"), null);
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await screen.findByText(THANKS);
    assert.equal(screen.queryByRole("textbox"), null);
    assert.deepEqual(payloads, [
      { location: "/", widgetType: "nps", value: score },
    ]);
  });
}

test("NPS keyboard answers in words, then moves to that band's scores", async () => {
  const payloads: WidgetPayload[] = [];
  render(
    <NpsScore
      submit={async (payload) => {
        payloads.push(payload);
      }}
    />,
  );
  const notLikely = screen.getByRole("button", { name: "Not likely" });
  const maybe = screen.getByRole("button", { name: "Maybe" });
  act(() => notLikely.focus());
  fireEvent.keyDown(notLikely, { key: "ArrowRight" });
  assert.equal(document.activeElement, maybe);
  fireEvent.click(maybe);
  const seven = screen.getByRole("button", { name: "Score 7 of 10" });
  const eight = screen.getByRole("button", { name: "Score 8 of 10" });
  assert.equal(document.activeElement, seven);
  fireEvent.keyDown(seven, { key: "End" });
  assert.equal(document.activeElement, eight);
  fireEvent.keyDown(eight, { key: "ArrowRight" });
  assert.equal(document.activeElement, seven);
  assert.deepEqual(
    payloads,
    [],
    "navigation does not submit before activation",
  );
  fireEvent.click(eight);
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  await screen.findByText(THANKS);
  assert.deepEqual(payloads, [{ location: "/", widgetType: "nps", value: 8 }]);
});

test("NPS changing the answer drops the unsent score and note", () => {
  render(<NpsScore />);
  fireEvent.click(screen.getByRole("button", { name: "Not likely" }));
  fireEvent.click(screen.getByRole("button", { name: "Score 3 of 10" }));
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "Draft" },
  });
  const maybe = screen.getByRole("button", { name: "Maybe" });
  act(() => maybe.focus());
  fireEvent.click(maybe);
  assert.equal(screen.queryByRole("textbox"), null);
  assert.equal(
    document.activeElement,
    screen.getByRole("button", { name: "Score 7 of 10" }),
    "focus follows the new answer to its first score",
  );
  assert.equal(
    screen.getByRole("button", { name: "Maybe" }).getAttribute("aria-pressed"),
    "true",
  );
  assert.deepEqual(
    within(screen.getByRole("group", { name: "Recommendation score" }))
      .getAllByRole("button")
      .map((button) => button.getAttribute("aria-pressed")),
    ["false", "false"],
  );
});

test("NPS Cancel returns to the question in words", () => {
  render(<NpsScore />);
  fireEvent.click(screen.getByRole("button", { name: "Not likely" }));
  fireEvent.click(screen.getByRole("button", { name: "Score 3 of 10" }));
  const cancel = screen.getByRole("button", { name: "Cancel" });
  cancel.focus();
  fireEvent.click(cancel);
  assert.equal(
    screen.queryByRole("group", { name: "Recommendation score" }),
    null,
  );
  assert.equal(
    screen
      .getByRole("button", { name: "Not likely" })
      .getAttribute("aria-pressed"),
    "false",
  );
  assert.equal(
    document.activeElement,
    screen.getByRole("button", { name: "Not likely" }),
  );
});

test("a rating submit handler reads the score straight from its payload", async () => {
  const scores: number[] = [];
  render(
    <NpsScore
      submit={async (payload) => {
        scores.push(payload.value);
      }}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Very likely" }));
  fireEvent.click(screen.getByRole("button", { name: "Score 9 of 10" }));
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
  });
  assert.deepEqual(scores, [9]);
});

test("a negative pick sent with a note thanks the user for the note", async () => {
  render(<EmojiFeedback />);
  fireEvent.click(screen.getByRole("button", { name: "Sad (2 of 5)" }));
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "Card got declined twice" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  await screen.findByText("Your note went straight to the team.");
  assert.equal(
    screen.getByRole("status").textContent,
    "Thanks, we'll look into it.Your note went straight to the team.",
  );
});

test("a negative pick sent without a note says it will be used", async () => {
  render(<EmojiFeedback followUp="never" />);
  fireEvent.click(screen.getByRole("button", { name: "Sad (2 of 5)" }));
  await screen.findByText("We'll use it to make things better.");
  assert.equal(
    screen.getByRole("status").textContent,
    "Thanks for the feedback!We'll use it to make things better.",
  );
});

test("an NPS promoter is glad they'd recommend us", async () => {
  render(<NpsScore />);
  fireEvent.click(screen.getByRole("button", { name: "Very likely" }));
  fireEvent.click(screen.getByRole("button", { name: "Score 9 of 10" }));
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  await screen.findByText("Glad you'd recommend us.");
  assert.equal(
    screen.getByRole("status").textContent,
    "Thanks for the feedback!Glad you'd recommend us.",
  );
});

test("a host's own thank-you replaces the outcome copy", async () => {
  render(<LikeDislike thankYouMessage="Cheers" thankYouDescription="Noted." />);
  fireEvent.click(screen.getByRole("button", { name: "Yes" }));
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  await screen.findByText("Noted.");
  assert.equal(screen.getByRole("status").textContent, "CheersNoted.");
});

test("NPS names the chosen answer's scores under the question", () => {
  const view = render(<NpsScore />);
  assert.equal(screen.queryByText("How unlikely, from 0 to 6?"), null);
  fireEvent.click(screen.getByRole("button", { name: "Not likely" }));
  assert.ok(screen.getByText("How unlikely, from 0 to 6?"));
  fireEvent.click(screen.getByRole("button", { name: "Very likely" }));
  assert.ok(screen.getByText("9 or 10?"));

  view.rerender(<NpsScore description="Be honest." />);
  assert.ok(screen.getByText("Be honest."));
  assert.equal(screen.queryByText("9 or 10?"), null);
});

test("a host can hide a thank-you line with null", async () => {
  render(<LikeDislike thankYouDescription={null} />);
  fireEvent.click(screen.getByRole("button", { name: "Yes" }));
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  await screen.findByText("Glad it worked!");
  assert.equal(screen.getByRole("status").textContent, "Glad it worked!");
});

test("the thank-you follows a note sent from the host's own field", async () => {
  function OwnField() {
    const { select, submitSelected } = useFeedbackContext();
    return (
      <button
        type="button"
        onClick={() => {
          select(0);
          void submitSelected("The export never finished");
        }}
      >
        Report
      </button>
    );
  }
  render(
    <FeedbackWidget widgetType="thumbs">
      <OwnField />
      <FeedbackFooter />
    </FeedbackWidget>,
  );
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Report" }));
  });
  await screen.findByText("Thanks, we'll look into it.");
});
