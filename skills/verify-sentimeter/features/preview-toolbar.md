# Preview toolbar

Each component page has one shared preview in `region "Live Preview"`. Its toolbar switches between Preview and Code, selects an example, and resets the widget. Card/Inline controls appear for the default example when inline is supported. The Code tab shows the selected example’s source. Switching tabs keeps a typed note.

## Sub-features

- `preview-example`: a shadcn combobox named "Example" selects "Default example" or a catalog example title, such as "Show why a send failed" or "Ask why only after a low pick". Example URLs use the `#example-…` anchor (for example `/components/emoji-feedback#example-error`). Switching examples resets the draft.
- `preview-layout`: for the default example when inline is supported, radiogroup "Variant" has radios "Card" and "Inline". The selection updates the preview and Code together.
- `preview-phone`: toggle button "Phone width" (`[pressed]` when on) shows the preview in a phone-width column when the viewport is wide enough.
- `preview-code`: tab "Code" shows tabpanel "Code" with "Copy code" and the current draft source. Changing the example or variant updates the code.
- `preview-reset`: "Reset" resets the current draft and returns to Preview. After a successful send, "View payload" exposes the submitted payload.
- `preview-installation`: Installation is the next section after the shared preview.

## How to get to it (user POV)

- On any `/components/<slug>` page, the shared preview and toolbar are at the top of `region "Live Preview"`.
- Example choices come from that component's catalog. There is no repeated `region "Examples"`.
- Only Emoji Feedback, Like / Dislike and Star Rating have an Inline variant.

## Driving it with sv

Preconditions:

- `$SV doctor` passes, and you have run `$SV open /components/emoji-feedback`.
- Set `P=(--within-role region --within-name "Live Preview")`.

- **Read the toolbar.** `$SV snapshot "${P[@]}" --out preview/01-default.aria.txt` shows the Preview and Code tabs, combobox "Example" with "Default example", any supported Variant radios, "Phone width" when available, and "Reset". Take `$SV screenshot --role region --name "Live Preview" --out preview/01-default.png`.
- **Select an example.** Run `$SV click --role combobox --name "Example" "${P[@]}"`, then `$SV click --role option --name "Show why a send failed"` outside that scope. The selected example is active in the shared preview. Its URL is `/components/emoji-feedback#example-error`. Selecting another example resets the draft.
- **Change variant.** Select "Default example". On a page with inline support, use `$SV click --role radio --name "Inline" "${P[@]}"`. Snapshot shows `radio "Inline" [checked]`; Code reflects the same variant. Choose "Card" to return.
- **Code tab.** `$SV click --role tab --name "Code" "${P[@]}"` shows `tabpanel "Code"` with "Copy code" and source matching the selected example and variant. Copy code, then snapshot: it shows `button "Copied"` and a status confirming the copy.
- **Reset.** Return to Preview, choose a reaction, send it and open "View payload". Check the JSON, then click "Reset". The draft returns to its initial state and the payload disappears.
- **Phone width.** When the viewport is wide enough, click `button "Phone width"`; snapshot shows `[pressed]` and the preview narrows. It is absent when the viewport is too narrow.
- **Proof.** Save before and after snapshots of `region "Live Preview"`, screenshots, then run `$SV net-check`.

## Gotchas

- Example selection resets widget state. Choose the example before interacting.
- Variant is available only on the default example and only when inline is supported.
- Preview and Code share a single draft. Scope checks to `region "Live Preview"`.
- `snapshot` needs a unique scope; `region "Live Preview"` is unique.
