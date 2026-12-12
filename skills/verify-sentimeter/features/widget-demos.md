# Widget demos

Each component page at `/components/<slug>` opens with a live preview of the
real widget, followed by an Examples section that repeats it in other setups.
A user picks a reaction. A negative pick opens an optional note with Cancel and
Send; other picks wait for Send (a round check inline, a Cancel and Send strip in the card). Sending shows a thank-you `status`, with no
account and no network request. Each preview has its own Reset button.

## Sub-features

- `demo-select`: a negative pick (emoji "Angry" or "Sad", thumbs "No", 1–2 stars, an NPS score of 0–6) is marked pressed and shows `textbox "Additional feedback"`, Cancel and Send.
- `demo-confirm`: any other pick ("Neutral (3 of 5)" and up, "Yes", 3 stars and up, "Maybe" or "Very likely" then a score) opens no note and waits for `button "Send"`. Only an example with `followUp="never"` ("Send every pick at once") sends on the pick.
- `demo-send`: Send replaces the stacked card with a focused `status` whose copy fits the outcome: "Thanks, we'll look into it." and "Your note went straight to the team." after a negative pick with a note, "Thanks for the feedback!" after other picks, "Glad it worked!" after thumbs "Yes". The inline bar shows the first line only.
- `demo-cancel`: Cancel clears an unsent choice and focuses the first reaction.
- `demo-reset`: Reset gives a fresh widget and focuses the first reaction.
- `demo-keyboard`: the reactions are one Tab stop; arrow keys, Home and End move within them, and Space or Enter chooses.
- `demo-examples`: region "Examples" repeats the widget under headings such as "Inline", "Send every pick at once" and "Your own question", each with its own Preview/Code tabs and Reset.
- `demo-nps`: NPS asks first ("Not likely", "Maybe", "Very likely"), then shows the matching scores.
- `demo-form-survey`: Feedback Form sends a required text; Survey sends one chosen reason with an optional note.

## How to get to it (user POV)

| Page                         | Group (repeats per example) | Reactions                                                                              |
| ---------------------------- | --------------------------- | -------------------------------------------------------------------------------------- |
| `/components/emoji-feedback` | "Emoji Feedback example"    | radios "Awful", "Bad", "Okay", "Good", "Great" in a radiogroup named by the title      |
| `/components/like-dislike`   | "Like / Dislike example"    | radios "Yes", "No" in a radiogroup named by the title                                  |
| `/components/star-rating`    | "Star Rating example"       | radios "1 star", "2 stars" … "5 stars" in a radiogroup named by the title              |
| `/components/nps`            | "NPS example"               | "Not likely", "Maybe", "Very likely", then "Score 0 of 10" … "Score 10 of 10"          |
| `/components/feedback-form`  | "Feedback Form example"     | `textbox "What happened?"` and `button "Send"`                                         |
| `/components/survey`         | "Survey example"            | radiogroup "Why are you leaving?" with "Too expensive" … "Other", then `button "Send"` |

- The docs sidebar (a `complementary` landmark, not `navigation`) links "Emoji Feedback", "Like / Dislike", "Star Rating", "NPS", "Feedback Form" and "Survey" to the same pages.
- The main preview sits in `region "Live Preview"`, above a note "Examples run locally. Nothing is sent or stored." The examples sit in `region "Examples"`.

## Driving it with sv

Preconditions:

- `$SV doctor` passes.
- Set `P=(--within-role region --within-name "Live Preview")` for the main preview and `E=(--within-role region --within-name "Examples")` for the examples.

- **Open.** `$SV open /components/emoji-feedback`, then `$SV snapshot "${P[@]}" --out emoji/01-idle.aria.txt`. It shows the Card/Inline switch and `group "Emoji Feedback example"` with `radiogroup "How was this page?"` and five unchecked radios.
- **Pick.** `$SV click --role radio --name "Bad" "${P[@]}"`. The snapshot shows `radio "Bad" [checked]`, `textbox "Note"`, `button "Cancel"` and the Send button.
- **Note and Send.** `$SV type --role textbox --name "Note" --text "Checkout froze twice" "${P[@]}"`, click Send, and `$SV wait --text "Thanks for the feedback!"`. During the short pretend save, Send shows a spinner and "Sending" at the same width. Take `$SV screenshot --role region --name "Live Preview" --out emoji/03-done.png`.
- **Cancel.** Pick "Bad", type a note, then click "Cancel". The pick and the note close and nothing is sent; pick "Bad" again and the typed note is back.
- **Inline.** Click `radio "Inline"` in the toolbar. The preview becomes a one-line pill; a pick opens the note and footer below it, with no description.
- **Keyboard.** After Reset, Tab into the faces, `$SV press ArrowRight` moves and checks the next face, and Space checks the focused one.
- **An example.** In "Ask why only after a low pick", `radio "Great"` shows only Send; `radio "Awful"` opens the note. In "Show why a send failed", the first Send shows the error under the note and Send becomes "Try again"; the second succeeds.
- **Thumbs and stars.** `/components/like-dislike` and `/components/star-rating` are the same primitive with `FeedbackThumbs` and `FeedbackStars`, so Pick, Note and Send, Cancel and Inline work as above. `$SV click --role radio --name "No" "${P[@]}"` opens the note; on the stars page, `radio "4 stars"` checks and fills stars 1 to 4. In "Ask why only after No", `radio "Yes"` shows only Send.
- **NPS.** `$SV open /components/nps`, then `$SV click --role button --name "Not likely" "${P[@]}"`. The snapshot shows `button "Not likely" [pressed]` and `group "Recommendation score"` with "Score 0 of 10" … "Score 6 of 10", the first one `[focused]`. `$SV click --role button --name "Score 3 of 10" "${P[@]}"` shows the note and Send; Send with the note empty leads to "Thanks for the feedback!", and with a note to "Thanks, we'll look into it.". After Reset, "Maybe" shows "Score 7 of 10" and "Score 8 of 10", and "Very likely" shows "Score 9 of 10" and "Score 10 of 10"; any of these shows Cancel and Send without a note.
- **Feedback Form.** `$SV open /components/feedback-form`. `button "Send"` is `[disabled]`. `$SV type --role textbox --name "What happened?" --text "Export button does nothing" "${P[@]}"` enables it. `$SV click --role button --name "Send" "${P[@]}"`, then `$SV wait --text "Got it. Sorry about that."`.
- **Survey.** `$SV open /components/survey`, then `$SV click --role radio --name "Too expensive" "${P[@]}"`. The snapshot shows `radio "Too expensive" [checked, focused]`, `textbox "What would make it worth the price? (optional)"` and an enabled `Send`. Send, then `$SV wait --text "Thanks for telling us."`.
- **Proof.** Finish with `$SV net-check`. It must report no requests leaving `127.0.0.1`.

## Gotchas

- Names repeat on every component page: each example is another `group "<Widget> example"` with the same reaction names. Scope the main preview with `region "Live Preview"`. A `--within-role group --within-name "Like / Dislike example"` scope also reaches the main preview in `click`, `hover`, `type` and `wait`, because a scope resolves to its first match, but `snapshot` with a repeated scope name exits with "N elements match".
- `--nth` counts the matches present now. When an example sends, its reactions leave the tree and every later example's index drops by one. Open the page again, or Reset, before targeting another example, and count from a fresh snapshot. Reset buttons and Code tabs never disappear, so their indices stay stable. An example's own tabs can also be scoped by its tablist, which carries the example heading, for example `--within-role tablist --within-name "Send every pick at once"`.
- On the faces, stars and thumbs pages any pick opens the note, except in the `when="negative"` examples, where only "Awful", "Bad", "1 star", "2 stars" or "No" do. On NPS, only a low score opens it.
- The thank-you is the status's text child; the `status` itself has no name. Wait with `--text "Glad it worked!"` (or whichever line the outcome shows), not with `--role status --name …`. Feedback Form and Survey use their own thank-you text.
- The example "Your own faces" names its faces "Rating 1 of 5" … "Rating 5 of 5", and "Hearts instead of stars" uses "Rate 1 heart" … "Rate 5 hearts".
- Reset keeps its name in every state; there is no "Try again". In the Preview tab it moves focus to the first reaction.
- Tab leaves the reaction group in one step. Use the arrow keys to move between reactions, including Yes and No.
- Changing the layout remounts the main preview and drops its state. Set the toolbar first, then interact (see [preview toolbar](./preview-toolbar.md)).

## Spec sheet

`/spec` renders every picker in both layouts and all five states (idle, picked,
sending, error, sent) at natural width and in a 288px container, with a
measurements table and parity checks between card and inline. It is local
only: `next dev` serves it, and a production build returns 404 unless it was
built with `SENTIMETER_SPEC=1`. The `status` reads "All N parity checks pass"
or "N parity checks fail", and each failing row names the part and both values.
