# Landing page

The landing page at `/` introduces Sentimeter with a hero, a short "why"
section, a directory of component cards and of pattern cards grouped by moment
(on an error, after a task, always there), and a closing section with one live
example widget. It also has the site navigation, search, and theme toggle.

## Sub-features

- `landing-hero`: region "Feedback components for your shadcn app" with "So users can tell you the moment something goes wrong." and the link "Browse components", which jumps to "Components" on the same page.
- `landing-why`: region "Your app will break. Let users tell you."
- `landing-directory`: region "Components" (six cards to `/components/<slug>`) and region "Where they fit" (headings "On an error", "After a task", "Always there", three cards each to `/components/patterns/<slug>`). Card previews are inert pictures.
- `landing-closing`: region "Add your first component" with the links "Browse components" and "Read the docs" and a live emoji widget, group "How was this page?".
- `landing-nav`: navigation "Main" with the links "Components" and "Docs", plus the links "Sentimeter home", "Search" and "Sentimeter on GitHub". The footer has navigation "Footer Build" ("Components", "Docs", "Design system"), "Footer Explore" ("GitHub", "For AI agents") and "Legal" ("Privacy").
- `landing-theme`: the "Toggle Color Theme" button switches between light and dark.
- `landing-hosted-hidden`: no waitlist teaser while hosted mode is off.

## How to get to it (user POV)

- Open the site root, or follow the "Sentimeter home" link in the header.

## Driving it with sv

Preconditions:

- `$SV doctor` passes, and you have run `$SV open /`. Run it again before each step that starts on the landing page.
- Set `H=(--within-role region --within-name "Feedback components for your shadcn app")`, `A=(--within-role region --within-name "Add your first component")` and `N=(--within-role navigation --within-name "Main")`.

- **Page.** `$SV snapshot` starts `RootWebArea "Sentimeter: feedback components for your shadcn app"` and lists the regions above.
- **Hero browse.** `$SV click --role link --name "Browse components" "${H[@]}"`, then `$SV screenshot --out landing/00-browse.png`. The title stays the same and the screenshot shows the "Components" heading and its cards at the top of the viewport.
- **Component card.** `$SV click --role link --name "Star Rating" --exact false`. The page becomes `RootWebArea "Star Rating component for React and shadcn/ui | Sentimeter"`.
- **Pattern card.** `$SV click --role link --name "Error page"`. The page becomes `RootWebArea "Error page pattern for React and shadcn/ui | Sentimeter"`.
- **Live example.** `$SV click --role radio --name "Good" "${A[@]}"`. The snapshot shows `radio "Good" [checked, focused]`, `textbox "Note"`, `button "Cancel"` and `button "Send"`. Then `$SV click --role button --name "Send" "${A[@]}"`. The region shows `status [focused]` with "Thanks for the feedback!".
- **Closing links.** `$SV click --role link --name "Browse components" "${A[@]}"` opens `RootWebArea "Feedback components for shadcn/ui | Sentimeter"`. `$SV click --role link --name "Read the docs" "${A[@]}"` opens `RootWebArea "Introduction to Sentimeter"`.
- **Header links.** `$SV click --role link --name "Docs" "${N[@]}"` opens `RootWebArea "Introduction to Sentimeter"`; "Components" opens `RootWebArea "Feedback components for shadcn/ui | Sentimeter"`.
- **Search.** `$SV click --role link --name "Search"`. The browser lands on the components page with `dialog "Search"` open and `combobox "Search" [focused]`.
- **Theme.** `$SV screenshot --out landing/01-theme-before.png`, then `$SV click --role button --name "Toggle Color Theme"` and `$SV screenshot --out landing/02-theme-after.png`. The two screenshots differ in background brightness.
- **Hosted hidden.** `$SV snapshot | grep -ic waitlist` prints `0`.
- **Proof.** Snapshots, before and after screenshots, and `$SV net-check`.

## Gotchas

- While `INSTALL_COMMANDS` is locked, the landing page shows no install command, package-manager tabs or "Copy command". Do not count their absence as a failure.
- Do not click "Sentimeter on GitHub" or the footer's "GitHub". They leave `127.0.0.1`, and `net-check` then fails the run.
- Two links are named "Browse components" and behave differently: the hero one only changes the hash (`#components`), the closing one opens `/components`. Always scope them.
- A card link's name is its preview text followed by its title, for example "Rate your onboarding 1 star … 5 stars Star Rating". Cards such as "Error page" are named by the title alone.
- "Was this helpful?" with `--exact false` matches three cards. Use the full name `"Was this helpful? Yes No Was this helpful?"` for the pattern card.
- On `/`, "Search" is a link; on docs pages it is `button "Search ⌘K"`.
- `$SV console /` reports the `/_vercel/insights/script.js` 404 and MIME error on every local build.
- Theme preference persists in the scratch Chrome profile for the rest of the run. Toggle it back, or expect the other theme on later pages.
