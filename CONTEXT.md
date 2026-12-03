# Sentimeter Context

This file names the main product concepts in Sentimeter. It is descriptive, not
an architecture decision log. Use it before domain-level refactors, architecture
work, or renaming product concepts.

For operating rules, read `AGENTS.md`. For visual design rules, read
`DESIGN_SYSTEM.md`.

## Product shape

Sentimeter is an open-source, shadcn-first feedback widget registry. Developers
browse and try widgets, install their source into a React app, and connect them
to their own backend. The public launch is the registry. Hosted Sentimeter
analytics is unreleased and available in development only; production offers a
waitlist when configured.

Sentimeter's core promise is accessible feedback UI that feels native inside the
developer's app. Evaluation and installation require no account or hosted setup.

## Runtime shape

Sentimeter uses three runtime surfaces:

- `apps/web` serves the public registry and docs without hosted providers. The
  production waitlist uses a server action. Clerk auth and Convex subscriptions
  are scoped to the unreleased development dashboard and tester.
- `apps/registry` serves shadcn registry JSON from a Cloudflare Worker so
  developers can install widgets with `shadcn add <url>`. Registry Item source
  is emitted from `packages/widgets` into a private, ignored staging tree before
  the public JSON is built.
- Convex stores waitlist signups for the public site and powers unreleased
  hosted analytics. Its development HTTP intake enforces project-key, origin,
  value, and rate rules. Published widgets use a custom submit handler or
  complete locally without persistence.

## Core Concepts

### Widget

An installable React feedback surface. Current widget types are `emoji`,
`thumbs`, `star`, `nps`, `form`, and `survey`. Widgets must work as open code inside the developer's
shadcn project, not as opaque iframes or remote embeds. `packages/widgets` is
the sole canonical source for Widget behavior; workspace imports and Registry
Items are two forms of that behavior.

Negative picks open an optional comment before submission: emoji and stars 1–2,
thumbs down (0), and NPS 0–6. Other picks wait for Send: a round check in the
inline bar, a Cancel and Send strip in the card. Hosts can set `followUp` to
`always` to ask for a comment after every pick, or `never` to send every pick
at once. Successful
confirmation stays on screen. NPS is a recommendation score from 0–10.

### Feedback Form

A stacked free-text widget, installed as `feedback-form`. It asks "What happened?"
and requires non-empty text. Its `form` payload carries trimmed `text` and
optional `context`, without a rating value. Context contains the page URL as
origin plus pathname (no query or hash), the pathname as route, browser and OS families inferred
from the user agent, and viewport width/height in CSS pixels. It samples context
after mount for the muted preview and again at each submit attempt. It collects
no raw user-agent string, versions, console errors, screenshots, or categories.
Without `submit`, the form sends and stores nothing.

Success shows "Got it. Sorry about that." and "We read every message." persistently.
`onDone` fires once about two seconds after confirmation appears, allowing a host
container to close itself. Unmounting cancels the pending callback. The form owns
no popover, dialog, sheet, or floating trigger.

### Survey

A stacked single-choice widget, installed as `survey`. It asks "Why are you
leaving?" with a host-supplied list of label/value pairs or five default reasons.
Picking a reason opens an optional note whose prompt follows the reason. Each
option may override that prompt with `notePlaceholder`; custom reasons default
to "Tell us more (optional)". Radio rows support arrow-key selection and stay
44px tall. Its `survey` payload includes the chosen string `value`, optional
trimmed `text`, and `location`; it collects no page or device context.

Skip calls `onSkip` without submitting, resetting, or showing confirmation. The
host decides whether to dismiss its container. Send requires a selected reason;
success shows "Thanks for telling us." persistently and calls `onDone` about two
seconds later. Unmounting cancels that pending callback. Failed submissions retain
the reason and note for retry. The host owns subscription cancellation and any
container around the widget.

### Block

A ready-made file for one spot in a host app, installed as a `registry:block`
that pulls in the widget it uses. Launch blocks: `floating-feedback` (pill with
a popover on desktop and a bottom sheet on phones), `report-problem` (dialog),
`error-feedback` (a Next.js `app/error.tsx`), `was-this-helpful`,
`after-task-rating`, and `cancel-flow-survey`. Block source lives in
`packages/widgets/src/blocks`. Containers close themselves through the widget's
`onDone`; the host keeps any real action, such as cancelling a plan.

### Directory

The public catalogue of every Widget and Block Sentimeter builds and
maintains. A Widget belongs in it only when the user tells the team something
that arrives through `submit`. It never lists third-party libraries.

### Situation

A moment in a user's journey (something breaks, something works, someone
leaves, someone has an idea) used as an alternative way to browse the
Directory. The primary grouping is by type.

### Registry Item

The shadcn registry JSON and generated source tree that install a Widget into a
host app. Registry Items are emitted from canonical Widget source, use
host-local imports, and install as readable modular open code. They should
depend on public URLs and local shadcn conventions so the developer does not
need custom package configuration after install.

### Widget Catalog

The public description of installable Widgets: identity, defaults, examples,
props, and documentation links. The catalog serves both human and agent docs;
Registry Items remain authoritative for installed files and dependencies.

### Waitlist Signup

A request to receive news about hosted analytics. The production form collects
an email address through a server action and a shared-secret-protected Convex
mutation. It validates the email, applies per-IP and global limits, and quietly
succeeds for duplicates. It creates no account, project, or feedback row.

### Local Completion

A widget submission with no `submit` handler. The widget displays confirmation
and sends or stores nothing. This is the default and the behavior of public
specimens.

### Custom Submit

A host-supplied async `submit` handler that receives `widgetType` and `location`,
with numeric `value` and optional `text` for ratings, or required `text` and optional
`context` for a form, or a string reason `value` and optional `text` for a survey. The host decides how to save the feedback. The
widget shows confirmation when the handler resolves and retains the response
for retry when it throws. `WidgetSubmitError` carries a useful message and an
optional retry delay.

### Hosted analytics (unreleased, local only)

These concepts belong to the unreleased dashboard. Their code opens only with
`HOSTED_ANALYTICS=live` plus Clerk and Convex keys; production never routes to
them.

#### Feedback Intake

The workflow that turns a submission from
the internal hosted tester into a stored feedback row. It
includes payload validation, API-key lookup, origin allowlisting, rate limiting,
text trimming, value validation, CORS response shaping, and Convex insertion.

#### Project

A developer-owned workspace for a product
or app that receives feedback. Projects
own API keys, allowed origins, feedback rows, dashboard analytics, and install
instructions.

#### API Key

A public publishable key used by the
internal hosted tester to identify a destination project. Keys can be rotated;
revoked keys must not accept feedback. Published widget props and payloads do
not include this key.

#### Allowed Origin

An optional list of browser origins
permitted to submit feedback for a project.
An empty list means development-friendly open intake. A non-empty list turns
origin checks into a first-class production gate.

#### Dashboard

The authenticated developer workspace for
projects, install guidance, API-key management, origin configuration, and
realtime analytics. Production routes show the coming-soon page instead.

#### Analytics

Aggregated feedback views derived from
Convex feedback rows: totals, rating
breakdowns, widget breakdowns, location breakdowns, and time series. Analytics
should make recent product sentiment visible without hiding the raw feedback
stream.

If docs conflict with code, treat code as current behavior and update docs when
practical.
