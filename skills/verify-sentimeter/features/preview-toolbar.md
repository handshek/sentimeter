# Preview toolbar

Above each component page's live preview, a toolbar lets a user switch between
the preview and its code, flip the layout between the stacked card and the
inline bar, narrow the frame to phone width, and reset the widget. The code
follows the chosen layout. Each example below the preview has a smaller
toolbar with only its Preview/Code tabs and Reset.

## Sub-features

- `preview-layout`: radiogroup "Layout" with radios "Stacked" and "Inline". Rating widgets only (emoji, thumbs, stars, NPS); the default is "Stacked", except Like / Dislike, which opens on "Inline". Arrow keys move the choice.
- `preview-phone`: toggle button "Phone width" (`[pressed]` when on) shows the widget in a phone-sized column with side borders.
- `preview-code`: tab "Code" in tablist "Component Example" shows tabpanel "Code" with a "Copy code" button and the source. A non-default layout appears as a prop (`layout="inline"`); the default is left out.
- `preview-reset`: "Reset" remounts the widget and returns to the Preview tab. It keeps the layout and phone width.
- `preview-examples`: each example in region "Examples" has a tablist named after its heading (for example "Hearts instead of stars") with its own Preview and Code tabs, plus a Reset.

## How to get to it (user POV)

- On any `/components/<slug>` page, the toolbar sits at the top of `region "Live Preview"`.
- Feedback Form and Survey show the toolbar without "Layout".

## Driving it with sv

Preconditions:

- `$SV doctor` passes, and you have run `$SV open /components/star-rating`.
- Set `P=(--within-role region --within-name "Live Preview")`.

- **Read the toolbar.** `$SV snapshot "${P[@]}" --out preview/01-default.aria.txt` shows `tab "Preview" [selected]`, `tab "Code"`, `radio "Stacked" [checked]`, `radio "Inline"`, `button "Phone width"` and `button "Reset"`. Take `$SV screenshot --role region --name "Live Preview" --out preview/01-stacked.png`.
- **Change layout.** `$SV click --role radio --name "Inline" "${P[@]}"`. The snapshot shows `radio "Inline" [checked, focused]`, and `$SV screenshot --role region --name "Live Preview" --out preview/02-inline.png` shows the one-line bar. `$SV press ArrowLeft` moves the choice back to `radio "Stacked" [checked, focused]`; click "Inline" again to continue.
- **Phone width.** `$SV click --role button --name "Phone width" "${P[@]}"`. The snapshot shows `button "Phone width" [pressed, focused]`, and `$SV screenshot --role region --name "Live Preview" --out preview/03-phone.png` shows the widget in a narrower bordered column. Click again to turn it off.
- **Code tab.** `$SV click --role tab --name "Code" "${P[@]}"`. The snapshot shows `tab "Code" [selected, focused]` and `tabpanel "Code"` with `button "Copy code"` and `<StarRating layout="inline" />`, split across lines. Then `$SV click --role radio --name "Stacked" "${P[@]}"`, and `$SV snapshot "${P[@]}" | grep -c '"inline"'` prints `0`: the code is now `<StarRating />`.
- **Copy code.** `$SV click --role button --name "Copy code" "${P[@]}"`, then snapshot at once. It shows `button "Copied"` and a `status` reading "code copied to clipboard.".
- **Reset.** `$SV click --role radio --name "Inline" "${P[@]}"`, `$SV click --role tab --name "Preview" "${P[@]}"`, `$SV click --role button --name "Rate 2 stars" "${P[@]}"`, then `$SV click --role button --name "Reset" "${P[@]}"`. The snapshot shows no star pressed, no textbox, `"Rate 1 star" [focused]`, and `radio "Inline" [checked]` still. Reset from the Code tab also switches back to `tab "Preview" [selected]`.
- **Example code.** `$SV click --role tab --name "Code" --within-role tablist --within-name "Hearts instead of stars"`. The example's tabpanel shows `glyph={{ glyph: "heart", … }}` in the code, and the main preview is unchanged.
- **Proof.** Save before and after snapshots of `region "Live Preview"`, the screenshots, then run `$SV net-check`.

## Gotchas

- "Phone width" is hidden below a 640 px window. After `$SV resize 400 900` it leaves the accessibility tree; `$SV resize 1280 900` (the launch size) brings it back.
- Changing the layout remounts the widget and drops its state. Set the toolbar first, then interact.
- Reset does not restore the layout or phone width. Set them back by hand.
- The Usage section below repeats the preview's code in tab "Local example", so its code also follows the layout. Scope Code-tab checks to `region "Live Preview"` to avoid reading it by mistake.
- `snapshot` needs a unique scope. `region "Live Preview"` is unique; `group "Star Rating example"` repeats once per example.
