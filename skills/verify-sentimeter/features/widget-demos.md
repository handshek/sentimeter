# Widget demos

Each component page at `/components/<slug>` opens with one shared live preview
of the real widget. The Example combobox selects catalog examples in that
preview; they are not repeated below it.
A default rating opens an optional note with Cancel and Send. Feedback stays
local. After a successful send, open "View payload" to inspect the answer.

## Sub-features

- `demo-select`: a pick checks its radio and reveals the note. The "Ask why only after a low pick" example limits the note to negative choices.
- `demo-confirm`: "Send on pick" submits immediately on click. Arrow keys change the pick without submitting.
- `demo-send`: Send shows a spinner while pending and a focused thank-you on success. The failed-send example keeps the draft for Retry.
- `demo-cancel`: Cancel clears an unsent choice and focuses the first reaction. The note remains available on the next pick.
- `demo-reset`: Reset clears the current example and focuses the first reaction.
- `demo-keyboard`: reactions have one tab stop. Arrow keys move and check the adjacent radio.
- `demo-examples`: combobox "Example" selects catalog examples such as "Show why a send failed" and "Ask why only after a low pick" in the shared preview. Switching examples resets the draft.
- `demo-nps`: NPS is the feedback card with radios "0" … "10"; every score opens the note, whose prompt follows the score ("What would make it a 10?" for 0–8, "What do you love most?" for 9–10).
- `demo-form-survey`: Feedback Form picks Bug, Idea or Other and sends a required note; Survey opens with Start, then four steps ("1 of 4" … "4 of 4") with Back, Skip on the optional last step, Next and Finish.

## How to get to it (user POV)

| Page                         | Group                    | Reactions                                                                          |
| ---------------------------- | ------------------------ | ---------------------------------------------------------------------------------- |
| `/components/emoji-feedback` | "Emoji Feedback example" | radios "Awful", "Bad", "Okay", "Good", "Great" in a radiogroup named by the title  |
| `/components/like-dislike`   | "Like / Dislike example" | radios "Yes", "No" in a radiogroup named by the title                              |
| `/components/star-rating`    | "Star Rating example"    | radios "1 star", "2 stars" … "5 stars" in a radiogroup named by the title          |
| `/components/nps`            | "NPS example"            | radios "0" … "10" in a radiogroup named by the title                               |
| `/components/feedback-form`  | "Feedback Form example"  | radios "Bug", "Idea", "Other", `textbox "Note"` and `button "Send"`                |
| `/components/survey`         | "Survey example"         | step 1 faces, step 2 radios "0" … "10", step 3 checkboxes, step 4 words and a note |

- The docs sidebar (a `complementary` landmark, not `navigation`) links "Emoji Feedback", "Like / Dislike", "Star Rating", "NPS", "Feedback Form" and "Survey" to the same pages.
- The shared preview sits in `region "Live Preview"`, above Installation. Its Example combobox selects catalog examples.

## Driving it with sv

Preconditions:

- `$SV doctor` passes.
- Set `P=(--within-role region --within-name "Live Preview")` for the shared preview.

- **Open.** `$SV open /components/emoji-feedback`, then `$SV snapshot "${P[@]}" --out emoji/01-idle.aria.txt`. It shows the Card/Inline switch and `group "Emoji Feedback example"` with `radiogroup "How was this page?"` and five unchecked radios.
- **Pick.** `$SV click --role radio --name "Bad" "${P[@]}"`. The snapshot shows `radio "Bad" [checked]`, `textbox "Note"`, `button "Cancel"` and the Send button.
- **Note and Send.** `$SV type --role textbox --name "Note" --text "Checkout froze twice" "${P[@]}"`, click Send, and `$SV wait --text "Thanks for the feedback!"`. While pending, the button keeps its width and shows a spinner with the accessible name "Sending". Take `$SV screenshot --role region --name "Live Preview" --out emoji/03-done.png`.
- **Cancel.** Pick "Bad", type a note, then click "Cancel". The pick and the note close and nothing is sent; pick "Bad" again and the typed note is back.
- **Inline.** Click `radio "Inline"` in the toolbar. The preview becomes a one-line pill; a pick opens the note and footer below it, with no description.
- **Keyboard.** After Reset, Tab into the faces, `$SV press ArrowRight` moves and checks the next face, and Space checks the focused one.
- **An example.** In "Ask why only after a low pick", `radio "Great"` shows only Send; `radio "Awful"` opens the note. In "Show why a send failed", the first Send shows the error under the note and Send becomes "Retry"; the second succeeds.
- **Thumbs and stars.** `/components/like-dislike` and `/components/star-rating` are the same primitive with `FeedbackThumbs` and `FeedbackStars`, so Pick, Note and Send, Cancel and Inline work as above. `$SV click --role radio --name "No" "${P[@]}"` opens the note; on the stars page, `radio "4 stars"` checks and fills stars 1 to 4. In "Ask why only after No", `radio "Yes"` shows only Send.
- **NPS.** `$SV open /components/nps`, then `$SV click --role radio --name "3" "${P[@]}"`. The snapshot shows `radio "3" [checked]`, `textbox "Note"`, Cancel and Send; the note's placeholder is "What would make it a 10?". `radio "10"` changes it to "What do you love most?". Send leads to "Thanks for the feedback!".
- **Feedback Form.** `$SV open /components/feedback-form`. `button "Send"` is `[disabled]`. `$SV click --role radio --name "Bug" "${P[@]}"`, then `$SV type --role textbox --name "Note" --text "Export button does nothing" "${P[@]}"` enables it. Send, then `$SV wait --text "Got it. We read every message."`.
- **Survey.** `$SV open /components/survey`. Click Start. `radio "Good"` enables Next; Next shows "2 of 4" and the 0–10 scale; step 3 takes checkboxes such as "Dashboard"; step 4 shows Back, Skip and Finish, with words "Bug", "Idea", "Other" and `textbox "Note"`. Finish shows "Sending", then "Thanks for the feedback!". The "A reward for answering" example finishes on "Thanks for answering" with the code, Copy and "Claim 20% off".
- **Proof.** Finish with `$SV net-check`. It must report no requests leaving `127.0.0.1`.

## Gotchas

- Choose an example before typing. Changing the example or variant starts a new draft. See the [preview toolbar](./preview-toolbar.md).
- The thank-you is the status’s text child. Wait for the text instead of the status’s accessible name.
- On NPS, the default opens the note for every score. "Ask why only after a low score" limits it to scores from 0 to 6.

## Spec sheet

`/spec` renders every picker in both layouts and all five states (idle, picked,
sending, error, sent) at natural width and in a 288px container, with a
measurements table and parity checks between card and inline. It is local
only: `next dev` serves it, and a production build returns 404 unless it was
built with `SENTIMETER_SPEC=1`. The `status` reads "All N parity checks pass"
or "N parity checks fail", and each failing row names the part and both values.
