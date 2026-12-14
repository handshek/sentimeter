# Landing page

The landing page at `/` introduces Sentimeter with a hero install command for
the floating feedback button, a directory of component and block cards grouped
by moment (something breaks, something works, someone leaves), links into the
docs and search, and a theme toggle. It has no live widgets; those live on the
component pages.

## Sub-features

- `landing-hero`: region "Your app will break. Let users tell you in seconds." with the install tabs, "Copy command", and the links "Browse components" (jumps to "When something breaks" on the same page) and "Star on GitHub".
- `landing-directory`: the regions "When something breaks", "After something works" and "When someone leaves", each a list of card links to `/components/<slug>` or `/components/patterns/<slug>`. Card previews are inert pictures; their text only adds to the link's name.
- `landing-nav`: navigation "Main" with the links "Components" and "Docs", plus the links "Search" and "Sentimeter on GitHub".
- `landing-theme`: the "Toggle Color Theme" button switches between light and dark.
- `landing-hosted-hidden`: no waitlist teaser while hosted mode is off.

## How to get to it (user POV)

- Open the site root, or follow the "Sentimeter home" link from any page.

## Driving it with sv

Preconditions:

- `$SV doctor` passes, and you have run `$SV open /`.
- Set `H=(--within-role region --within-name "Your app will break. Let users tell you in seconds.")` and `N=(--within-role navigation --within-name "Main")`.

- **Hero command.** `$SV click --role tab --name "bun" "${H[@]}"`. The snapshot shows `tabpanel "bun"` with `bunx shadcn@latest add "https://registry.handshek.workers.dev/r/floating-feedback.json"`. Then `$SV click --role button --name "Copy command" "${H[@]}"` and `$SV wait --text "command copied to clipboard."`.
- **Browse.** `$SV click --role link --name "Browse components" "${H[@]}"`, then `$SV screenshot --out landing/00-browse.png`. The screenshot shows the "When something breaks" heading and its cards at the top of the viewport.
- **Card link.** `$SV click --role link --name "Star Rating Component" --exact false`. The page becomes `RootWebArea "Star Rating component for React and shadcn/ui | Sentimeter"`.
- **Docs.** `$SV open /`, then `$SV click --role link --name "Docs" "${N[@]}"`. The page becomes `RootWebArea "Install a feedback component in shadcn/ui | Sentimeter"`, with a `complementary` sidebar linking "All components", "Docs", the six components ("Emoji Feedback" … "Survey") and the six blocks ("Floating feedback button" … "Cancel-flow survey"). The sidebar is not a `navigation` landmark. Take a snapshot to show it.
- **Components.** `$SV open /`, then `$SV click --role link --name "Components" "${N[@]}"`. The page becomes `RootWebArea "Feedback components for shadcn/ui | Sentimeter"`.
- **Search.** `$SV open /`, then `$SV click --role link --name "Search"`. The browser lands on the components page with `dialog "Search"` open and `combobox "Search" [focused]`.
- **Theme.** `$SV open /`, `$SV screenshot --out landing/01-theme-before.png`, then `$SV click --role button --name "Toggle Color Theme"` and `$SV screenshot --out landing/02-theme-after.png`. The two screenshots differ in background brightness. Docs pages use the same name.
- **Hosted hidden.** `$SV snapshot | grep -ic waitlist` prints `0`.
- **Proof.** Snapshots, before and after screenshots, and `$SV net-check`.

## Gotchas

- Do not click "Star on GitHub" or "Sentimeter on GitHub". They leave `127.0.0.1`, and `net-check` then fails the run.
- Card link names begin with the preview's text, for example "Rate 1 star Rate 2 stars … Star Rating Component One to five stars. …". Match them with `--exact false` and "<Title> Component" or "<Title> Block" (such as "Was this helpful? Block").
- "Browse components" changes only the hash (`#when-something-breaks`); the page title stays the same. Prove it with a screenshot of the section, not with the title.
- On `/`, "Search" is a link; on docs pages it is `button "Search ⌘K"`, which opens the same dialog in place.
- The package-manager tab shares its remembered choice with the component pages; see [install command](./install-command.md).
- Theme preference persists in the scratch Chrome profile for the rest of the run. Toggle it back, or expect the other theme on later pages.
