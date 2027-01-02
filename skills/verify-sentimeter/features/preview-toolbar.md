# Preview toolbar

Each component page has one shared preview in `region "Live Preview"`. The toolbar switches between Preview and Code and resets the widget. Example buttons sit below the preview. Card/Inline controls appear for the default example when inline is supported. The Code tab shows the selected example’s source. Switching tabs keeps a typed note.

## Sub-features

- `preview-example`: buttons in `group "Examples"` select the running example. On Emoji Feedback, "Default", "Send on pick" and "Error" are visible immediately. Expand "7 more" for the rest. Example URLs use the `#example-…` anchor (for example `/components/emoji-feedback#example-error`). Switching examples resets the draft.
- `preview-layout`: for the default example when inline is supported, radiogroup "Variant" has radios "Card" and "Inline". The selection updates the preview and Code together.
- `preview-phone`: toggle button "Phone width" (`[pressed]` when on) shows the preview in a phone-width column when the viewport is wide enough.
- `preview-code`: tab "Code" shows tabpanel "Code" with "Copy code" and the current draft source. Changing the example or variant updates the code.
- `preview-reset`: "Reset" resets the current draft and returns to Preview. After a successful send, "View payload" exposes the submitted payload.
- `preview-installation`: Installation is the next section after the shared preview.

## How to get to it (user POV)

- On any `/components/<slug>` page, the shared preview and toolbar are in `region "Live Preview"`.
- Example choices come from that component's catalog. There is no repeated `region "Examples"`.
- Only Emoji Feedback, Like / Dislike and Star Rating have an Inline variant.

## Driving it with sv

Preconditions:

- `$SV doctor` passes, and you have run `$SV open /components/emoji-feedback`.
- Set `P=(--within-role region --within-name "Live Preview")`.

- **Read the toolbar.** `$SV snapshot "${P[@]}" --out preview/01-default.aria.txt` shows the Preview and Code tabs, "Default" pressed in the Examples group, any supported Variant radios, "Phone width" when available, and "Reset". Take `$SV screenshot --role region --name "Live Preview" --out preview/01-default.png`.
- **Select an example.** Run `$SV click --role button --name "Error" "${P[@]}"`. The selected example is active in the shared preview. Its URL is `/components/emoji-feedback#example-error`. Selecting another example resets the draft.
- **Long example on a phone.** At 390 px, expand "7 more" and select "Faces in your own form". The Preview tab and the start of the form should be in view. Collapse with "Fewer" and check that the active example stays visible.
- **Change variant.** Select "Default". On a page with inline support, use `$SV click --role radio --name "Inline" "${P[@]}"`. Snapshot shows `radio "Inline" [checked]`; Code reflects the same variant. Choose "Card" to return.
- **Code tab.** `$SV click --role tab --name "Code" "${P[@]}"` shows `tabpanel "Code"` with "Copy code" and source matching the selected example and variant. Copy code, then snapshot: it shows `button "Copied"` and a status confirming the copy.
- **Reset.** Return to Preview, choose a reaction, send it and open "View payload". Check the JSON, then click "Reset". The draft returns to its initial state and the payload disappears.
- **Phone width.** When the viewport is wide enough, click `button "Phone width"`; snapshot shows `[pressed]` and the preview narrows. It is absent when the viewport is too narrow.
- **Proof.** Save before and after snapshots of `region "Live Preview"`, screenshots, then run `$SV net-check`.

## Gotchas

- Example selection resets widget state. Choose the example before interacting.
- Variant is available only on the default example and only when inline is supported.
- Preview and Code share a single draft. Scope checks to `region "Live Preview"`.
- `snapshot` needs a unique scope; `region "Live Preview"` is unique.
