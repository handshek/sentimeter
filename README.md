# Sentimeter

Open-source feedback widgets for shadcn apps. Install accessible React source,
match your app's theme, and connect your own backend. No account required.

![Sentimeter feedback widgets](.github/assets/hero.png)

[Browse widgets](https://try-sentimeter.vercel.app/components) ·
[Getting started](https://try-sentimeter.vercel.app/components/getting-started) ·
[Design system](https://try-sentimeter.vercel.app/design-system) ·
[Agent docs](https://try-sentimeter.vercel.app/llms.txt) ·
[Contributing](CONTRIBUTING.md)

## Install a Widget

Start with a React + TypeScript + Tailwind app configured for
[shadcn](https://ui.shadcn.com/docs/installation).

```sh
bunx shadcn@latest add "https://registry.handshek.workers.dev/r/emoji-feedback.json"
```

Also available: [Like / Dislike](https://try-sentimeter.vercel.app/components/like-dislike)
and [Star Rating](https://try-sentimeter.vercel.app/components/star-rating).
Docs include Bun, pnpm, npm, and Yarn commands, live previews, and exact files.

Emoji Feedback installs as one file, `components/ui/emoji-feedback.tsx`, next
to your other shadcn components. You build it from parts, like shadcn's
Sidebar, and delete the parts you don't need:

```tsx
"use client";

import {
  EmojiFeedback,
  EmojiFeedbackError,
  EmojiFeedbackFaces,
  EmojiFeedbackFooter,
  EmojiFeedbackNote,
  EmojiFeedbackSend,
  EmojiFeedbackCancel,
  EmojiFeedbackThanks,
  EmojiFeedbackTitle,
} from "@/components/ui/emoji-feedback";

export function FeedbackExample() {
  return (
    <EmojiFeedback
      onSubmit={async (feedback) => {
        const response = await fetch("/api/feedback", {
          method: "POST",
          body: JSON.stringify(feedback),
        });
        if (!response.ok) throw new Error("Couldn't save your feedback.");
      }}
    >
      <EmojiFeedbackTitle>How was this page?</EmojiFeedbackTitle>
      <EmojiFeedbackFaces />
      <EmojiFeedbackNote placeholder="Tell us more (optional)" />
      <EmojiFeedbackError />
      <EmojiFeedbackFooter>
        <EmojiFeedbackCancel />
        <EmojiFeedbackSend />
      </EmojiFeedbackFooter>
      <EmojiFeedbackThanks />
    </EmojiFeedback>
  );
}
```

`onSubmit` receives `{ rating, note }`; throw to show the error and Try again.
Without it, **nothing is sent or stored** and the widget finishes locally. The
faces follow your shadcn icon library, or pass `variant="emoji"`.

![Stacked and inline feedback flows](.github/assets/demo.gif)

[Watch the demo video](.github/assets/demo.mp4).

Emoji Feedback uses only your local shadcn Button, Textarea, utilities and theme
tokens. The other widgets still install a wrapper plus the shared
feedback-system folder until they are rebuilt as primitives. You own the
installed source; no runtime Sentimeter package or iframe is needed.

## Design System

Sentimeter's [design system](https://try-sentimeter.vercel.app/design-system)
covers the whole product: typography, semantic light/dark
colors, spacing, surfaces, icons, motion, component states, and complete page
patterns. The website and docs share these coded foundations. Explore the live
specimens or read [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) for source ownership and
the contribution contract.

For installed feedback widgets, the host remains in control of its global theme.
The widget inherits your app’s colors, font, and radius. Pick the card or the
inline bar, and swap in your own glyphs:

```tsx
<EmojiFeedback variant="inline">…</EmojiFeedback>
<StarRating glyph={{ glyph: "❤️", label: "heart" }} />
```

The widget downloads no fonts and ships no stylesheet.

Emoji Feedback styles itself with your shadcn tokens and exposes `data-state`,
`data-variant` and `data-note` for your own CSS. For the other widgets, the
installed `feedback-system/design-system.ts` owns the recipes. Use typed
`FeedbackStyle` overrides through the `style` prop for local `--feedback-*`
tokens, or reuse the compound components for a new widget composition. See the
[widget design reference](https://try-sentimeter.vercel.app/design-system/widgets)
for examples and the composition contract.

## Agents

Start at [llms.txt](https://try-sentimeter.vercel.app/llms.txt). Each component has
a Markdown endpoint and a Copy as Markdown action. Merge this entry into your
existing `components.json` to enable namespaced installation:

```json
{
  "registries": {
    "@sentimeter": "https://registry.handshek.workers.dev/r/{name}.json"
  }
}
```

Then use `bunx shadcn@latest add @sentimeter/emoji-feedback` (or
`@sentimeter/like-dislike` / `@sentimeter/star-rating`). Full-URL installation
works without namespace configuration. Use
[shadcn's existing MCP integration](https://ui.shadcn.com/docs/mcp); no custom
Sentimeter MCP server is required.

## Work on the Public Site

Use the Bun version declared in `package.json` and Node.js 20.9 or later.

```sh
git clone https://github.com/handshek/sentimeter.git
cd sentimeter
bun install
bun run dev
```

Open [localhost:3000](http://localhost:3000). The homepage, catalog, previews,
human docs, and agent docs work without hosted environment variables. See
[CONTRIBUTING.md](CONTRIBUTING.md) and [onboarding](docs/onboarding.md) for checks.

## Hosted analytics is coming

The public release is the widget registry. Hosted analytics is unreleased and
available for development only. The production `/dashboard` page offers a
waitlist when its Convex URL and secret are configured. Sign-in and project
routes redirect there; `/widgets` redirects to the catalog.

Maintainers developing the hosted dashboard set `HOSTED_ANALYTICS=live` with
Clerk and Convex keys (see [apps/web/.env.example](apps/web/.env.example) and the
[onboarding guide](docs/onboarding.md)), then run `bun run dev:hosted`. Installed widgets submit through your
own handler or complete locally.

## Architecture

- `packages/widgets/src`: canonical widget behavior for workspace previews and installed source.
- `apps/registry`: adapter and Cloudflare Worker serving the shadcn registry.
- `apps/web`: public registry/docs, production waitlist, and unreleased hosted
  analytics for development.
- `apps/web/lib/widget-catalog.ts`: public descriptions and examples;
  registry manifest owns installed paths and dependencies.

Generated `.generated` and `apps/registry/public/r/` trees are ignored build output. Do not edit
them. See [system architecture](docs/architecture/system-architecture.md) and
[project documentation](docs/README.md) for details.

The links and install commands above use the current hosts from
[apps/registry/site.config.ts](apps/registry/site.config.ts). Domain changes start
there; follow the [deployment runbook](docs/ops/runbook.md) to update routing,
regenerate the registry, and refresh these examples.

## Checks and Registry Builds

```sh
bun run test
bun run check-types
bun run lint
bun run build
bun run check-registry
bun run check-design
bun run check-docs
```

`check-registry` builds and type-checks installed source in a temporary host.
`registry:emit` emits staging; `registry:build` refreshes ignored public JSON.
The registry deploys after verified pushes to `master`. Vercel builds deploy
Convex only when `VERCEL_ENV=production` and `CONVEX_DEPLOY_KEY` is non-empty.
Other builds run `bun run build`, so the public site can deploy before production
Convex is configured. Configure deployment secrets using the
[runbook](docs/ops/runbook.md). `check-env` validates development hosted
configuration; it is not required for public-site work.

## License

[MIT](LICENSE).
