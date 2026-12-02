# Install command

Each component page, and the landing hero, shows the `shadcn add` command,
with a tab per package manager and a copy button. The component page also says
what the install adds, can list every file path, and offers the page as
Markdown for coding agents.

## Sub-features

- `install-tabs`: the tabs "bun", "pnpm", "npm" and "yarn" switch the command shown in the tabpanel of the same name. The choice is remembered.
- `install-copy`: "Copy command" copies the command. The button then reads "Copied", and a status says "command copied to clipboard.".
- `install-files`: a summary line ("Adds `components/sentimeter/<slug>.tsx` and the shared `components/sentimeter/feedback-system/` folder."), a "View all N files" disclosure, and a line naming the shadcn components and packages it adds or reuses.
- `install-markdown`: the "Copy as Markdown" button in the page header, and the route `/components/<slug>/markdown`.
- `install-llms`: `/llms.txt` gives an index for agents.

## How to get to it (user POV)

- `region "Installation"` on `/components/<slug>`.
- The landing hero at `/`, which has the same tabs and "Copy command" for the floating feedback button block.
- "Copy as Markdown" under the page heading.

## Driving it with sv

Preconditions:

- `$SV doctor` passes, and you have run `$SV open /components/star-rating`.
- Set `I=(--within-role region --within-name "Installation")`.

- **Read the command.** `$SV snapshot "${I[@]}" | grep -A2 'tabpanel "bun"'`. It shows `bunx shadcn@latest add "https://registry.handshek.workers.dev/r/star-rating.json"`.
- **Switch manager.** `$SV click --role tab --name "pnpm" "${I[@]}"`. The snapshot shows `tab "pnpm" [selected]`, and a `tabpanel "pnpm"` with `pnpm dlx shadcn@latest add` and the same registry URL.
- **Copy.** `$SV click --role button --name "Copy command" "${I[@]}"`, then `$SV wait --text "command copied to clipboard."`. The snapshot shows `button "Copied"` and the status text.
- **File list.** `$SV click --role button --name "View all 18 files" "${I[@]}"`. The button becomes `[expanded, focused]`, and `region "View all 18 files"` lists one `listitem` per path, starting with `components/sentimeter/star-rating.tsx`, then `components/sentimeter/feedback-system/index.ts`. The count must match the registry: 18 on 2026-12-02, the widget item's one file plus the 17 files of `feedback-system.json`. Below the list, a paragraph reads "Adds or reuses the shadcn Button and Textarea and Label components, plus the lucide-react package."
- **Copy as Markdown.** `$SV click --role button --name "Copy as Markdown"`, then `$SV wait --text "Markdown copied to clipboard."` at once (it reverts after 1.4 s). A snapshot taken straight away shows `button "Copied"` and the `status` under `heading "Star Rating"`. The copied text is the same Markdown as the route below.
- **Markdown.** `curl -s -D - http://127.0.0.1:3107/components/star-rating/markdown` returns `200`, `content-type: text/markdown; charset=utf-8`, and a body starting with `# Star Rating`. `curl -s http://127.0.0.1:3107/llms.txt | head` starts with `# Sentimeter`.
- **Proof.** Save the snapshots and the curl output under `install/`, then run `$SV net-check`.

## Gotchas

- Commands always point at the production registry URL, even on the local site. That's correct; to test what that URL serves, use [registry](./registry.md).
- The package-manager choice persists in the run's Chrome profile and is shared by every page, the landing hero included. After choosing "pnpm" here, `/` opens on `tab "pnpm" [selected]`. Click the tab you need rather than assuming "bun".
- The file count differs per widget: read the "View all N files" name from a snapshot before clicking it.
- `/components/<slug>.md` returns 404. The Markdown route is `/components/<slug>/markdown`.
- Copying works in this headless Chrome. If "Copied" never appears, the copy failed; it isn't a timing problem. Check for `role="alert"` with a manual-copy fallback.
- The status text is the button label without its leading "Copy": "command copied to clipboard.", "code copied to clipboard.", "Markdown copied to clipboard.". The lower-case start is current behaviour, not a regression. Builds without PR #59 announce "as Markdown copied to clipboard."; that is the old bug.
- The Usage section has its own "Copy code" button. Scope install checks to `region "Installation"`.
