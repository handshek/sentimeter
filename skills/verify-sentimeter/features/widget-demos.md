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

| Page                         | Group (repeats per example) | Reactions                                                                                    |
| ---------------------------- | --------------------------- | -------------------------------------------------------------------------------------------- |
| `/components/emoji-feedback` | "Emoji Feedback example"    | "Angry (1 of 5)", "Sad (2 of 5)", "Neutral (3 of 5)", "Happy (4 of 5)", "Delighted (5 of 5)" |
| `/components/like-dislike`   | "Like / Dislike example"    | "Yes", "No"                                                                                  |
| `/components/star-rating`    | "Star Rating example"       | "Rate 1 star", "Rate 2 stars" … "Rate 5 stars"                                               |
| `/components/nps`            | "NPS example"               | "Not likely", "Maybe", "Very likely", then "Score 0 of 10" … "Score 10 of 10"                |
| `/components/feedback-form`  | "Feedback Form example"     | `textbox "What happened?"` and `button "Send"`                                               |
| `/components/survey`         | "Survey example"            | radiogroup "Why are you leaving?" with "Too expensive" … "Other", then `button "Send"`       |

- The docs sidebar (a `complementary` landmark, not `navigation`) links "Emoji Feedback", "Like / Dislike", "Star Rating", "NPS", "Feedback Form" and "Survey" to the same pages.
- The main preview sits in `region "Live Preview"`, above a note "Examples run locally. Nothing is sent or stored." The examples sit in `region "Examples"`.

## Driving it with sv

Preconditions:

- `$SV doctor` passes.
- Set `P=(--within-role region --within-name "Live Preview")` for the main preview and `E=(--within-role region --within-name "Examples")` for the examples.

- **Open.** `$SV open /components/emoji-feedback`, then `$SV snapshot "${P[@]}" --out emoji/01-idle.aria.txt`. It shows the toolbar and `group "Emoji Feedback example"` with all five faces and no state.
- **Select.** `$SV hover --role button --name "Sad (2 of 5)" "${P[@]}"`, then `$SV click --role button --name "Sad (2 of 5)" "${P[@]}"` and `$SV wait --role button --name "Sad (2 of 5)" --state pressed "${P[@]}"`. The snapshot shows `button "Sad (2 of 5)" [pressed, focused]`, then `textbox "Additional feedback"`, `Cancel` and `Send`.
- **Comment.** `$SV type --role textbox --name "Additional feedback" --text "Checkout froze twice" "${P[@]}"`. The snapshot shows `textbox "Additional feedback" value="Checkout froze twice" [focused]`.
- **Send.** `$SV click --role button --name "Send" "${P[@]}"`, then `$SV wait --text "Thanks, we'll look into it."`. The snapshot shows the card replaced by `status [focused]` with "Thanks, we'll look into it." and "Your note went straight to the team.". Take `$SV screenshot --role region --name "Live Preview" --out emoji/03-done.png`.
- **Reset.** `$SV click --role button --name "Reset" "${P[@]}"`. The snapshot shows the idle faces with `"Angry (1 of 5)" [focused]`.
- **Confirm.** `$SV click --role button --name "Happy (4 of 5)" "${P[@]}"`. No note appears; the card shows Cancel and Send. `$SV click --role button --name "Send" "${P[@]}"`, then `$SV wait --text "Thanks for the feedback!"`; the second line reads "Glad it went well.". Reset again.
- **Cancel.** `$SV click --role button --name "Sad (2 of 5)" "${P[@]}"`, then `$SV click --role button --name "Cancel" "${P[@]}"`. No face is pressed, the textbox, Cancel and Send are gone, and focus is on `"Angry (1 of 5)" [focused]`.
- **Keyboard.** `$SV click --role button --name "Reset" "${P[@]}"` focuses "Angry (1 of 5)". `$SV press ArrowRight` moves focus to "Sad (2 of 5)", then `$SV press Space`. The snapshot shows `button "Sad (2 of 5)" [pressed, focused]`, then `Cancel` and `Send`.
- **An example.** `$SV open /components/emoji-feedback`, then `$SV click --role button --name "Sad (2 of 5)" "${E[@]}" --nth 3`. That is the fourth match, under the heading "Send every pick at once". `$SV wait --text "We'll use it to make things better."`, and `$SV snapshot "${E[@]}"` shows `status [focused]` under that heading while the other examples stay idle. `$SV click --role button --name "Reset" "${E[@]}" --nth 3` brings it back.
- **Thumbs.** `$SV open /components/like-dislike`. The main preview opens in the inline layout. `$SV click --role button --name "No" "${P[@]}"` shows the note, Cancel and Send; after Cancel, `$SV click --role button --name "Yes" "${P[@]}"` shows the round `button "Send"` in the bar; click it, then `$SV wait --text "Glad it worked!"`.
- **NPS.** `$SV open /components/nps`, then `$SV click --role button --name "Not likely" "${P[@]}"`. The snapshot shows `button "Not likely" [pressed]` and `group "Recommendation score"` with "Score 0 of 10" … "Score 6 of 10", the first one `[focused]`. `$SV click --role button --name "Score 3 of 10" "${P[@]}"` shows the note and Send; Send with the note empty leads to "Thanks for the feedback!", and with a note to "Thanks, we'll look into it.". After Reset, "Maybe" shows "Score 7 of 10" and "Score 8 of 10", and "Very likely" shows "Score 9 of 10" and "Score 10 of 10"; any of these shows Cancel and Send without a note.
- **Feedback Form.** `$SV open /components/feedback-form`. `button "Send"` is `[disabled]`. `$SV type --role textbox --name "What happened?" --text "Export button does nothing" "${P[@]}"` enables it. `$SV click --role button --name "Send" "${P[@]}"`, then `$SV wait --text "Got it. Sorry about that."`.
- **Survey.** `$SV open /components/survey`, then `$SV click --role radio --name "Too expensive" "${P[@]}"`. The snapshot shows `radio "Too expensive" [checked, focused]`, `textbox "What would make it worth the price? (optional)"` and an enabled `Send`. Send, then `$SV wait --text "Thanks for telling us."`.
- **Proof.** Finish with `$SV net-check`. It must report no requests leaving `127.0.0.1`.

## Gotchas

- Names repeat on every component page: each example is another `group "<Widget> example"` with the same reaction names. Scope the main preview with `region "Live Preview"`. A `--within-role group --within-name "Emoji Feedback example"` scope also reaches the main preview in `click`, `hover`, `type` and `wait`, because a scope resolves to its first match, but `snapshot` with a repeated scope name exits with "N elements match".
- `--nth` counts the matches present now. When an example sends, its reactions leave the tree and every later example's index drops by one. Open the page again, or Reset, before targeting another example, and count from a fresh snapshot. Reset buttons and Code tabs never disappear, so their indices stay stable. An example's own tabs can also be scoped by its tablist, which carries the example heading, for example `--within-role tablist --within-name "Send every pick at once"`.
- Only negative picks open the note. Use "Sad (2 of 5)", "No", "Rate 2 stars" or a low NPS score to reach Cancel and Send. The examples "Ask for a note after every pick" and "Inline with a note every time" open it for every pick.
- The thank-you is the status's text child; the `status` itself has no name. Wait with `--text "Glad it worked!"` (or whichever line the outcome shows), not with `--role status --name …`. Feedback Form and Survey use their own thank-you text.
- The example "Your own faces" names its faces "Rating 1 of 5" … "Rating 5 of 5", and "Hearts instead of stars" uses "Rate 1 heart" … "Rate 5 hearts".
- Reset keeps its name in every state; there is no "Try again". In the Preview tab it moves focus to the first reaction.
- Tab leaves the reaction group in one step. Use the arrow keys to move between reactions, including Yes and No.
- Changing the layout remounts the main preview and drops its state. Set the toolbar first, then interact (see [preview toolbar](./preview-toolbar.md)).
