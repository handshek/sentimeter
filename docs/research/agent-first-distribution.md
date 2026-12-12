# Agent-first distribution

Research date: 2026-12-03. How coding agents find, choose and install a
component library today, and what Sentimeter should ship so an agent reaches
for it unprompted and wires it correctly. Sources are official docs, specs and
source code, fetched on the research date. shadcn source claims are pinned to
`shadcn-ui/ui` main at commit `7850282` (2026-12-03). Sentimeter registry and
install URLs are written as placeholders (`<registry-url>`, `<namespace>`)
because install commands are not public yet.

## Summary

- An agent can only search a shadcn registry it already knows the name of.
  There is no global search across all registries. The cheapest way to become
  known is the shadcn Registry Directory, which makes `@<namespace>/<item>`
  work in the CLI with no setup.
- The text an agent sees is mostly `name`, `title` and `description`. Search
  matches only those three fields, and the MCP "view" tool prints only name,
  description, type, file count and dependencies. Write descriptions for
  agents.
- shadcn's own agent skill tells agents to "use existing components first" and
  to "check community registries too". That is the opening Sentimeter should
  aim at.
- llms.txt is a small Markdown index of links to Markdown pages. It is widely
  published and read on demand. `llms-full.txt` is not part of the spec.
- Agent Skills (`SKILL.md`) load by description only, then pull full
  instructions on demand. A pushy, intent-based description decides whether
  the skill fires.
- A library MCP server earns its place when there is live data or an account
  to act on. For discovery and install, the shadcn MCP already covers any
  compatible registry.
- v0, Lovable and Bolt do not search third-party shadcn registries on their
  own. v0 opens a registry item from a URL ("Open in v0"). Lovable installs
  npm packages. Bolt imports design systems on paid Team plans.
- Widgets that work the moment an agent drops them in use one of five
  patterns: work with nothing, a public write-only key, a CLI that provisions a
  claimable account, a bring-your-own handler, or errors written for the agent.

## 1. How an agent finds a shadcn component

**What this teaches:** the four ways a component can be addressed, how a
registry gets listed so its name resolves without setup, what the CLI and MCP
server actually do, and which registry fields agents read.

### Addresses

The CLI accepts four kinds of address
([registryDependencies](https://ui.shadcn.com/docs/registry/registry-item-json#registrydependencies)):

| Address        | Example                        | Needs setup?                                      |
| -------------- | ------------------------------ | ------------------------------------------------- |
| Built-in name  | `button`                       | No. Resolves to shadcn's own registry.            |
| Namespace      | `@acme/login-form`             | Only if `@acme` is not in the Registry Directory. |
| Full URL       | `<registry-url>/r/<item>.json` | No.                                               |
| GitHub address | `owner/repo/item#v1.2.0`       | No. Needs a `registry.json` at the repo root.     |

GitHub addresses work without a registry server or published JSON
([GitHub registries](https://ui.shadcn.com/docs/registry/github)). The only
built-in namespace in source is `@shadcn`
([constants.ts](https://github.com/shadcn-ui/ui/blob/main/packages/registry/src/registry/constants.ts)).

### Namespaces in components.json

A project maps a namespace to a URL template under `registries`. `{name}` is
required, `{style}` is optional, and an object form adds `headers` and
`params`, with `${VAR}` expanded from the environment
([Namespaces](https://ui.shadcn.com/docs/registry/namespace)). The docs say
"The CLI never automatically adds registries" on that page, but the directory
page and the source show one exception: namespaces listed in the directory.

### The Registry Directory

- When you run `shadcn add` or `shadcn search`, "the CLI will automatically
  check the registry index for the registry you are looking for and add it to
  your `components.json` file"
  ([Registry Directory](https://ui.shadcn.com/docs/registry/registry-index)).
  The full list is served at `https://ui.shadcn.com/r/registries.json`.
- In source, `add`, `search`, `view` and `init` call
  `ensureRegistriesInConfig`, which falls back to that index for any
  namespace missing from `components.json` or `package.json`
  ([registries.ts](https://github.com/shadcn-ui/ui/blob/main/packages/shadcn/src/utils/registries.ts)).
- To get listed: add an entry to
  [`apps/v4/registry/directory.json`](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/directory.json),
  run `pnpm validate:registries`, open a pull request. Once merged, it is
  published immediately
  ([Registry Directory](https://ui.shadcn.com/docs/registry/registry-index)).
- Requirements: open source and public; a valid `registry.json`; a flat
  registry with `/registry.json` and `/<item>.json` at the root; and the
  `files` array in the index must not include `content`
  ([same page](https://ui.shadcn.com/docs/registry/registry-index)).
- An entry has `name`, `homepage`, `url`, `description`, an optional `author`
  and an SVG `logo`. The file had 641 entries on the research date. None
  describes itself as a feedback widget library; the closest are `@tentui`
  (lists "star ratings") and `@sunui` (lists "feedback" blocks)
  ([directory.json](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/directory.json)).
- Listed registries are monitored. Hourly index checks, daily item samples and
  a weekly `shadcn add --dry-run` feed a 100 point health score (reliability
  45, correctness 25, installability 20, setup 10). Directory order is
  `0.8 * health + 20 * min(1, log(1 + items) / log(501))`
  ([Registry Health](https://ui.shadcn.com/docs/registry/health)).
- The directory page warns users that community registries are third-party
  and to "Always review code on installation"
  ([Directory](https://ui.shadcn.com/docs/directory)).

### CLI behaviour

From the [CLI reference](https://ui.shadcn.com/docs/cli):

- `search <registries...> -q <query>` (alias `list`) lists or filters a
  registry's items. Registry names must start with `@` or be URLs. You cannot
  search "everything".
- `view <items...>` prints an item before install.
- `add <items...>` installs; `--dry-run`, `--diff` and `--view` preview.
- `docs <component>` and `info --json` give agents component docs and the
  project's setup.

By default `search` downloads the whole `registry.json` and filters locally. A
large registry can filter server-side by returning a `pagination` object
([Dynamic search](https://ui.shadcn.com/docs/registry/dynamic-search)). The
local filter is a fuzzy match over `name`, `title` and `description` only
([search.ts](https://github.com/shadcn-ui/ui/blob/main/packages/registry/src/registry/search.ts)).

After `add`, the CLI prints the item's `docs` string
([add-components.ts](https://github.com/shadcn-ui/ui/blob/main/packages/registry/src/add-components.ts)).
That is the one place a registry can speak to an agent at install time.

### shadcn MCP server

Setup is `shadcn mcp init --client claude|cursor|vscode|opencode`, or a manual
entry for Codex in `~/.codex/config.toml`
([MCP Server](https://ui.shadcn.com/docs/mcp)). It "works out of the box with
any shadcn-compatible registry" provided `registry.json` sits at the root of
the registry ([MCP for registry developers](https://ui.shadcn.com/docs/registry/mcp)).

Tools, from [mcp/index.ts](https://github.com/shadcn-ui/ui/blob/main/packages/shadcn/src/mcp/index.ts):

| Tool                                | What it returns                                                              |
| ----------------------------------- | ---------------------------------------------------------------------------- |
| `get_project_registries`            | Namespaces configured in `components.json`.                                  |
| `list_items_in_registries`          | Items in given or all configured registries, paginated.                      |
| `search_items_in_registries`        | Fuzzy search over item names and descriptions.                               |
| `view_items_in_registries`          | Name, description, type, file count, dependencies.                           |
| `get_item_examples_from_registries` | Full code of items matching patterns like `{item}-demo` or `example-{item}`. |
| `get_add_command_for_items`         | The `shadcn add` command to run.                                             |
| `get_audit_checklist`               | A fixed post-install checklist (imports, deps, lint, types).                 |

Two consequences, read from source:

- The MCP formatter prints `description` but not `title`, `docs`,
  `categories` or `meta`
  ([mcp/utils.ts](https://github.com/shadcn-ui/ui/blob/main/packages/shadcn/src/mcp/utils.ts)).
- The MCP reads registries from `components.json` and `package.json` only and
  does not call the directory fallback
  ([api.ts `getRegistriesConfig`](https://github.com/shadcn-ui/ui/blob/main/packages/registry/src/registry/api.ts)).
  So an MCP-only agent needs the namespace configured first, or runs the CLI
  once. This is an inference from source, not stated in the docs.

shadcn's best practices for MCP-friendly registries: clear descriptions,
accurate `dependencies`, `registryDependencies` for relationships, kebab-case
names ([MCP for registry developers](https://ui.shadcn.com/docs/registry/mcp)).

### shadcn's agent skill

`npx skills add shadcn/ui` installs a skill that runs `shadcn info --json` and
loads CLI, theming, registry and MCP knowledge
([Skills](https://ui.shadcn.com/docs/skills)). Its first principle: "Use
existing components first. Use `npx shadcn@latest search` to check registries
before writing custom UI. Check community registries too."
([SKILL.md](https://github.com/shadcn-ui/ui/blob/main/skills/shadcn/SKILL.md)).
An agent with this skill is already primed to look for a feedback registry; it
just needs to know the name.

### Registry item fields agents read

From [registry-item.json](https://ui.shadcn.com/docs/registry/registry-item-json) and the source files above:

| Field                  | Used for                                                                                   | Seen by agents?                          |
| ---------------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------- |
| `name`                 | Identity and the install address. Fuzzy-searched.                                          | Yes: search, MCP, add command.           |
| `title`                | Short human label. Fuzzy-searched.                                                         | Search only; MCP output omits it.        |
| `description`          | Longer explanation. Fuzzy-searched.                                                        | Yes, everywhere. The main lever.         |
| `type`                 | Decides target path (`registry:block`, `registry:component`, `registry:file`, ...).        | Yes; MCP can filter by type.             |
| `dependencies`         | npm packages to install.                                                                   | Yes, in MCP view.                        |
| `registryDependencies` | Other items to install first, resolved recursively and topologically sorted.               | Indirectly, through what gets installed. |
| `docs`                 | Message printed after `shadcn add`.                                                        | Yes, at install time in the CLI.         |
| `categories`           | "Organize your registry item."                                                             | Not by search or MCP output in source.   |
| `meta`                 | Free key/value data.                                                                       | Not by search or MCP output in source.   |
| `envVars`              | Written to `.env.local` or `.env`, never overwriting. Docs say dev or example values only. | At install.                              |

Namespace resolution, recursive dependency resolution and config merging are
described in [Namespaces](https://ui.shadcn.com/docs/registry/namespace).

### Where Sentimeter stands

`apps/registry/registry.json` has 16 `registry:block` items with short
descriptions, no `docs`, `categories` or `meta`, no `example-*` or `*-demo`
items, and `registryDependencies` written as full URLs. The site already
serves an llms.txt that points to per-widget Markdown and says no custom MCP
server is needed (`apps/web/lib/widget-markdown.ts`).

## 2. llms.txt and llms-full.txt

**What this teaches:** the exact format, who reads it, and what the good ones
put at the top.

- Spec v2.1 (modified 2026-11-28): a Markdown file at `/llms.txt` or any
  subpath. Required: one H1. Then a blockquote summary, optional `Base URL:`
  line, free Markdown (H3 and below), then H2 sections that each hold a list
  of links, each a Markdown link followed by `: notes` ([llmstxt.org](https://llmstxt.org/)).
- Pages should also exist as clean Markdown at the same URL with `.md`, and can
  advertise it with `rel="alternate" type="text/markdown"` and point back with
  `rel="describedby"`, as HTML links or a `Link:` header
  ([llmstxt.org](https://llmstxt.org/)).
- Agents "view or search `llms.txt` to find the information they need, then
  follow the relevant links". The `Optional` section no longer has special
  meaning ([changes](https://llmstxt.org/changes.html)).
- `llms-full.txt` does not appear in the spec or its change log
  ([llmstxt.org](https://llmstxt.org/)). It is a convention some sites follow.
- Consumers named by the spec: coding agents and chat assistants generally;
  Mintlify generates the file; Chrome Lighthouse audits for it; OpenAI,
  Anthropic and Gemini publish their own ([llmstxt.org](https://llmstxt.org/)).
  Lighthouse fails only on a server error and marks a missing file N/A
  ([Lighthouse](https://developer.chrome.com/docs/lighthouse/agentic-browsing/llms-txt)).
  Context7 indexes llms.txt files as a source
  ([Context7 llms.txt](https://context7.com/llms.txt)).

What good ones look like, checked on the research date:

| Site   | llms.txt                                                                                                                                                                                               | llms-full.txt                                       |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| shadcn | 12 KB. One-line summary, then sections (Overview, Installation, Components by group), each link with a one-line note. Pages serve as `.md` ([llms.txt](https://ui.shadcn.com/llms.txt)).               | 404.                                                |
| Vercel | Opens with "When to use Vercel" bullets and "How agents can use this index" rules (ask before changing account resources; how to search docs without login) ([llms.txt](https://vercel.com/llms.txt)). | 404 at root; a 13 MB file at `/docs/llms-full.txt`. |
| Stripe | 99 KB. Opens with direct instructions to agents (check the latest package version, which sandbox to use), then Docs links ([llms.txt](https://docs.stripe.com/llms.txt)).                              | 404.                                                |

The pattern in the strong examples: a summary that says what the product is
for, a short block of rules for agents, then curated links to Markdown.

## 3. AGENTS.md and Agent Skills

**What this teaches:** the difference between always-on project instructions
and on-demand skills, and how a library can ship either.

### AGENTS.md

- Plain Markdown at the repo root, a "README for agents", no required fields.
  Nested files in subfolders take precedence for files beneath them. Used by
  over 60k open-source projects and read by Codex, Jules, Cursor, Copilot's
  coding agent, Gemini CLI, Zed, Windsurf and others. Stewarded by the Agentic
  AI Foundation under the Linux Foundation ([agents.md](https://agents.md/)).
- Claude Code reads `AGENTS.md` only when there is no `CLAUDE.md` in or above
  the working directory, unless the `CLAUDE.md` imports it. Subdirectory
  `AGENTS.md` files load when Claude opens a file there
  ([Claude Code memory](https://code.claude.com/docs/en/memory#agents-md)).
- Implication for a library: an AGENTS.md is the host's file, not the
  library's. A snippet the agent pastes into the host's AGENTS.md, or a nested
  file next to installed source, is the realistic way in. A nested file will
  not load in Claude Code if the host has a root `CLAUDE.md`.

### Agent Skills

- A skill is a folder with `SKILL.md`: YAML frontmatter (`name` up to 64
  chars matching the folder, `description` up to 1024 chars, optional
  `license`, `compatibility`, `metadata`, `allowed-tools`) and free Markdown,
  plus optional `scripts/`, `references/`, `assets/`
  ([specification](https://agentskills.io/specification)).
- Progressive disclosure: at startup agents load only name and description;
  the full file loads when a task matches
  ([overview](https://agentskills.io/home)). "The description carries the
  entire burden of triggering." Write it as "Use this skill when...", focus on
  user intent, "err on the side of being pushy", and test with about 20
  should and should-not trigger prompts
  ([optimizing descriptions](https://agentskills.io/skill-creation/optimizing-descriptions)).
- Agents tend to consult skills only for tasks beyond what they can do alone
  ([same page](https://agentskills.io/skill-creation/optimizing-descriptions)).
  A feedback widget looks easy to hand-roll, so the description must name what
  hand-rolling misses (backend, accessibility, submission states).
- Claude Code loads skills from `~/.claude/skills/`, project
  `.claude/skills/`, nested `.claude/skills/` in subfolders, and plugins
  ([Claude Code skills](https://code.claude.com/docs/en/skills)).
- Distribution: `npx skills add <owner/repo>` from skills.sh, which shadcn
  uses for its own skill ([skills.sh](https://skills.sh/),
  [shadcn Skills](https://ui.shadcn.com/docs/skills)). A shadcn registry item
  can also carry agent files: the GitHub registry docs list "Agent workflows:
  AGENTS.md, .cursor/rules/\*, .claude/commands/\*" as distributable
  ([GitHub registries](https://ui.shadcn.com/docs/registry/github)), placed
  with `registry:file` and a `target`
  ([registry-item.json](https://ui.shadcn.com/docs/registry/registry-item-json#files)).

Real examples of libraries shipping skills: shadcn
([SKILL.md](https://github.com/shadcn-ui/ui/blob/main/skills/shadcn/SKILL.md));
Stripe, whose plugin sets up its MCP server and skills
([Stripe MCP](https://docs.stripe.com/mcp)); Clerk, whose CLI "agent mode
installs Clerk agent skills globally"
([Clerk quickstart](https://clerk.com/docs/nextjs/getting-started/quickstart.md)).

Not verified: Cursor-specific rules and skills docs. `cursor.com/docs/llms.txt`
served Grok Build documentation on the research date.

## 4. MCP servers for libraries

**What this teaches:** when a library should run its own MCP server, and how
the official registry works.

- For finding and installing registry items, the shadcn MCP covers any
  compatible registry with no work from the registry author
  ([MCP for registry developers](https://ui.shadcn.com/docs/registry/mcp)).
- Products with an account and live data ship their own: Stripe's lets agents
  "interact with the Stripe API and search the Stripe knowledge base"
  ([Stripe MCP](https://docs.stripe.com/mcp)); PostHog's acts on analytics
  data ([PostHog MCP](https://posthog.com/docs/model-context-protocol)). The
  dividing line is whether there is something to read or change beyond docs.
- The official MCP Registry is a preview "centralized metadata repository for
  publicly accessible MCP servers". It stores `server.json` metadata that
  points to a package or a remote URL, verifies namespaces by GitHub or DNS,
  and is meant to be consumed by downstream aggregators, not directly by host
  apps ([about](https://modelcontextprotocol.io/registry/about)).
- To list: add `mcpName` to `package.json` (for npm), install
  `mcp-publisher`, `mcp-publisher init` to write `server.json`,
  `mcp-publisher login github` (or DNS), `mcp-publisher publish`
  ([quickstart](https://modelcontextprotocol.io/registry/quickstart)). GitHub
  auth gives `io.github.<user>/*`; DNS auth gives the reverse-domain prefix,
  with the TXT record on the apex
  ([authentication](https://modelcontextprotocol.io/registry/authentication)).
- Lovable lets workspaces add any MCP registry endpoint but ships no catalog of
  its own ([Lovable MCP registries](https://docs.lovable.dev/integrations/mcp-registries.md)).

For Sentimeter today: no own server. A Sentimeter MCP server becomes worth it
only when hosted analytics ships and there is feedback data for an agent to
read.

## 5. Context7 and similar doc indexes

**What this teaches:** how a library ends up in the doc tools agents call
mid-task.

- Context7 serves version-specific docs and examples through a REST API,
  hosted MCP server and `ctx7` CLI. It indexes GitHub, GitLab and Bitbucket
  repos, websites, llms.txt files, OpenAPI specs and Confluence. Libraries are
  addressed as `/org/project`
  ([Context7 llms.txt](https://context7.com/llms.txt)).
- Anyone can add a public library by pasting the repo URL at
  `context7.com/add-library`
  ([Adding libraries](https://context7.com/docs/adding-libraries)).
- It parses documentation files (`.md`, `.mdx`, `.rst`, `.txt`, and others).
  Raw source is not indexed when docs exist, so "a library's docs are expected
  to show the important usage examples". English only
  ([same page](https://context7.com/docs/adding-libraries)).
- A root `context7.json` sets `projectTitle`, `description`, `folders`,
  `excludeFolders`, `excludeFiles` and `rules` (guidance shown to agents).
  Descriptions that are instructions to agents or promotional are rejected; one
  bad rule drops all rules. Owners can claim the library for an admin panel
  ([Library owners](https://context7.com/docs/library-owners)).
- Refresh is automatic by popularity, or on every push with the Context7
  GitHub Action ([Adding libraries](https://context7.com/docs/adding-libraries)).

Format that helps: Markdown docs in the repo with complete, copyable usage
examples, including a working `submit` handler.

## 6. v0, Lovable and Bolt

**What this teaches:** which app builders can pull a third-party shadcn item,
and how.

- **v0.** "Open in v0" opens one public registry item via
  `https://v0.dev/chat/api/open?url=[URL]`. It does not support `cssVars`,
  `css`, `envVars`, namespaced registries or header auth; only a `token` query
  parameter ([Open in v0](https://ui.shadcn.com/docs/registry/open-in-v0)).
  The Platform API can start a chat from a registry URL with
  `v0.chats.init({ type: 'registry', ... })`
  ([v0 docs](https://v0.app/docs/llms.txt)). Design Systems 2.0 saves a team's
  system as a skill imported from repos, packages, docs and Figma; the older
  registry-based guide is labelled legacy ([v0 docs](https://v0.app/docs/llms.txt)).
  v0 can also search the web, run terminal commands in its sandbox and use
  MCP servers ([v0 agentic features](https://v0.app/docs/llms.txt)).
- **Lovable.** Its docs do not mention shadcn registries; they mention shadcn
  only in example instructions ("Use shadcn/ui components when possible"). It
  installs any public npm package and, for well-known problems, "prefers
  proven libraries over hand-rolled code and picks a suitable package for you"
  ([npm packages](https://docs.lovable.dev/tips-tricks/npm-packages.md),
  [docs](https://docs.lovable.dev/llms-full.txt)).
- **Bolt.** Its help center does not mention shadcn. Design systems import
  from GitHub, npm, Storybook, websites or files, on paid Team plans, and take
  45 to 60 minutes ([Add your design system](https://support.bolt.new/design-system/add-design-system.md)).
  It supports MCP connectors ([Bolt MCP](https://support.bolt.new/integrations/mcp.md)).

Not verified: whether Lovable or Bolt agents ever run `shadcn add` against a
third-party registry. Their docs neither describe nor rule it out.

## 7. The "no backend" problem

**What this teaches:** the patterns that let a widget work the second an agent
adds it, with real products.

| Product              | What makes it work out of the box                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Pattern                                         |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Vercel Analytics     | No key. Enable once in the dashboard; the platform adds same-origin routes under `/_vercel/insights/*` on the next deploy ([quickstart](https://vercel.com/docs/analytics/quickstart)). In development, `debug` turns on by itself and logs every event to the console; `mode` is auto-detected from `NODE_ENV` ([package](https://vercel.com/docs/analytics/package)).                                                                                                                                                                                                                                                                                    | Host supplies identity; dev logs locally.       |
| Sentry User Feedback | The DSN is "safe to keep public" because it only submits events ([DSN](https://docs.sentry.io/concepts/key-terms/dsn-explainer)). `feedbackIntegration` injects a widget bottom right; `captureFeedback` sends from your own UI ([User Feedback](https://docs.sentry.io/platforms/javascript/user-feedback)). Still needs an account for the DSN.                                                                                                                                                                                                                                                                                                          | Public write-only key; own-UI API.              |
| PostHog surveys      | The project token is write-only ([llms.txt](https://posthog.com/llms.txt)). `npx @posthog/wizard` installs and configures, and works for LLM coding agents ([surveys install](https://posthog.com/docs/surveys/installation)). A custom feedback form is just `posthog.capture("survey sent", ...)` from your own UI ([custom surveys](https://posthog.com/docs/surveys/implementing-custom-surveys)).                                                                                                                                                                                                                                                     | Public key; wizard; own UI.                     |
| Formspree            | A "claim URL" an agent builds from query parameters (fields, rules, email target). The user signs in, Formspree creates the form, the user pastes the endpoint back ([llms.txt](https://formspree.io/llms.txt)).                                                                                                                                                                                                                                                                                                                                                                                                                                           | Agent-built claim link.                         |
| Formbricks           | Needs a Cloud account (or self-host) and a Workspace ID plus `appUrl` before the SDK runs ([quickstart](https://formbricks.com/docs/surveys/website-app-surveys/quickstart.md), [framework guides](https://formbricks.com/docs/surveys/website-app-surveys/framework-guides.md)).                                                                                                                                                                                                                                                                                                                                                                          | Counterexample: account first.                  |
| Clerk                | Keyless mode was removed (editor's note, August 2026) ([Core 3](https://clerk.com/changelog/2026-03-03-core-3)). Its replacement, `clerk init`, "needs no Clerk account", detects agent environments, runs non-interactively so "no keys pass through the conversation", provisions a claimable app and writes dev keys to `.env.local`. Signing in later claims it ([quickstart](https://clerk.com/docs/nextjs/getting-started/quickstart.md)). A missing key throws an error telling "you and your agent" to run init; the post gives both 7.8.0 and 7.9.6 as the starting version ([blog](https://clerk.com/blog/accountless-setup-clerk-init-nextjs)). | Claimable provisioning; agent-addressed errors. |

The five patterns, and where Sentimeter already is:

1. **Work with nothing.** Sentimeter already completes locally without a
   `submit` handler. Vercel's lesson is to make that visible in development
   (log the payload) so neither the agent nor the user mistakes "done" for
   "saved".
2. **Public write-only key.** Sentry and PostHog. Relevant to hosted
   analytics later, not now.
3. **CLI that provisions a claimable account.** Clerk and Formspree. The
   strongest agent pattern, but it needs a live backend, so it belongs to
   hosted analytics.
4. **Bring your own handler.** Sentry `captureFeedback` and PostHog
   `capture` both accept feedback from someone else's UI. Sentimeter's
   `submit` prop is this pattern; short recipes that forward to these tools
   give an agent a backend the user may already have.
5. **Errors written for the agent.** Clerk's missing-key error names the exact
   next command. A dev-only warning when no `submit` is passed can do the
   same.

## 8. Ranked checklist for Sentimeter

Highest leverage first.

1. **Get listed in the shadcn Registry Directory.** Makes
   `@<namespace>/<item>` resolve in `add`, `search` and `view` with zero
   config, and puts Sentimeter in the directory that shadcn's skill tells
   agents to check. Check the flat layout and no-`content` index rule first.
   ([Registry Directory](https://ui.shadcn.com/docs/registry/registry-index),
   [SKILL.md](https://github.com/shadcn-ui/ui/blob/main/skills/shadcn/SKILL.md))
2. **Rewrite every item `description` for agents.** It is the only rich field
   both search and MCP show. Include the words users type (feedback, rating,
   CSAT, NPS, thumbs, "was this helpful", survey) and the contract ("works
   without a backend; pass `submit` to save").
   ([search.ts](https://github.com/shadcn-ui/ui/blob/main/packages/registry/src/registry/search.ts),
   [mcp/utils.ts](https://github.com/shadcn-ui/ui/blob/main/packages/shadcn/src/mcp/utils.ts))
3. **Add a `docs` string to each item.** The CLI prints it right after
   install, at the moment the agent decides how to wire `submit`.
   ([add-components.ts](https://github.com/shadcn-ui/ui/blob/main/packages/registry/src/add-components.ts))
4. **Ship example items named `example-<item>` or `<item>-demo`.** The MCP
   examples tool searches those patterns and returns full code, so an agent
   copies a correct `submit` wiring instead of guessing.
   ([mcp/index.ts](https://github.com/shadcn-ui/ui/blob/main/packages/shadcn/src/mcp/index.ts))
5. **Make "no backend" visible and agent-readable.** Dev-only console log of
   the payload when no `submit` is passed, and a warning that names the fix.
   Mirrors Vercel's dev debug and Clerk's agent-addressed error.
   ([Vercel package](https://vercel.com/docs/analytics/package),
   [Clerk blog](https://clerk.com/blog/accountless-setup-clerk-init-nextjs))
6. **Publish `submit` recipes for backends hosts already have.** A route
   handler, PostHog `capture`, Sentry `captureFeedback`, a Formspree endpoint.
   Turns "no backend" into "your backend" in a few lines.
   ([PostHog](https://posthog.com/docs/surveys/implementing-custom-surveys),
   [Sentry](https://docs.sentry.io/platforms/javascript/user-feedback),
   [Formspree](https://formspree.io/llms.txt))
7. **Ship a Sentimeter Agent Skill.** A pushy, intent-based description ("Use
   when adding user feedback, ratings, NPS or a report-a-problem flow, even if
   the user does not name a library") so agents load it before hand-rolling.
   Distribute with `npx skills add <owner/repo>` and optionally as a
   `registry:file` item. Test triggering with about 20 prompts.
   ([optimizing descriptions](https://agentskills.io/skill-creation/optimizing-descriptions),
   [GitHub registries](https://ui.shadcn.com/docs/registry/github))
8. **Sharpen llms.txt.** Add a "When to use Sentimeter" block and short
   agent rules at the top, as Vercel and Stripe do; serve `.md` alternates
   with `Link` headers. Skip `llms-full.txt` unless asked; it is not in the
   spec. ([llmstxt.org](https://llmstxt.org/),
   [Vercel](https://vercel.com/llms.txt), [Stripe](https://docs.stripe.com/llms.txt))
9. **Add the repo to Context7 with a `context7.json`.** Point `folders` at the
   docs, add factual `rules` (always pass `submit` to persist; keep 44px
   targets). Agents using Context7 then get correct examples mid-task.
   ([Library owners](https://context7.com/docs/library-owners))
10. **Offer an AGENTS.md snippet.** A few lines a host can paste so later
    agent sessions keep using Sentimeter and its `submit` contract. Lower
    leverage because the host owns the file and Claude Code may not read it.
    ([agents.md](https://agents.md/),
    [Claude Code memory](https://code.claude.com/docs/en/memory#agents-md))
11. **Add "Open in v0" buttons.** Cheap reach into v0, using full item URLs.
    Keep full-URL `registryDependencies`, since v0 does not resolve
    namespaces, and avoid `cssVars`/`css` in items meant for v0.
    ([Open in v0](https://ui.shadcn.com/docs/registry/open-in-v0))
12. **Fill `categories`.** Harmless and future-proof, but neither search nor
    MCP output uses it today.
    ([search.ts](https://github.com/shadcn-ui/ui/blob/main/packages/registry/src/registry/search.ts))
13. **Defer a Sentimeter MCP server and MCP Registry listing** until hosted
    analytics has data to read. Then publish `server.json` with DNS auth for a
    domain namespace. ([MCP Registry](https://modelcontextprotocol.io/registry/about),
    [authentication](https://modelcontextprotocol.io/registry/authentication))
14. **Open question: an npm package.** Lovable installs npm packages and Bolt
    imports from npm; neither documents shadcn registries. Worth testing
    before building. ([Lovable](https://docs.lovable.dev/tips-tricks/npm-packages.md),
    [Bolt](https://support.bolt.new/design-system/add-design-system.md))

## Could not verify

- Whether Lovable or Bolt agents run `shadcn add` against third-party
  registries.
- Cursor's own docs on rules and skills (its docs index served other content).
- Which Clerk version first throws on missing keys (7.8.0 or 7.9.6).
- That the shadcn MCP never consults the directory: read from source at
  commit `7850282`, not stated in the docs, and could change.
