# Registry

The registry Worker serves each widget and block as shadcn registry JSON at
`/r/<name>.json`. `shadcn add <url>` fetches it, installs the wrapper, and
follows `registryDependencies` to the shared `feedback-system` item (or, for a
block, to its widget item) and the shadcn primitives. This is how developers
get Sentimeter.

## Sub-features

- `registry-items`: the components `emoji-feedback`, `like-dislike`, `star-rating`, `nps`, `feedback-form` and `survey`, the shared `feedback-system`, the blocks (such as `floating-feedback`), and the `registry` index return `200 application/json`.
- `registry-shape`: a widget item is `type: "registry:block"` with one file and `registryDependencies` pointing at `feedback-system`. `feedback-system` carries the shared files and depends on `button`, `textarea`, `label` and `lucide-react`. A block depends on a widget item plus shadcn primitives.
- `registry-missing`: unknown names return `404`.
- `registry-install`: `shadcn add` into a host project gives code that type-checks.

## How to get to it (user POV)

- A developer runs the command from a component page's Installation section, for example `bunx shadcn@latest add "https://registry.handshek.workers.dev/r/emoji-feedback.json"`.
- Tools and browsers fetch `https://registry.handshek.workers.dev/r/<name>.json` directly.

## Driving it with sv

Preconditions:

- `$SV launch --registry`, and `$SV doctor` reports `registry answers on :8797`.
- Set `EV=$($SV evidence)` and `mkdir -p "$EV/registry"`, so downloads stay out of the repository.

- **Fetch an item.** `curl -s -D - http://127.0.0.1:8797/r/emoji-feedback.json -o "$EV/registry/emoji.json"`, then `bun -e 'const j=require(process.argv[1]);console.log(j.name,j.type,j.files.length,j.registryDependencies)' "$EV/registry/emoji.json"`. Expect `200`, `Content-Type: application/json`, and `emoji-feedback registry:block 1 [ "https://registry.handshek.workers.dev/r/feedback-system.json" ]`.
- **Every item.** `curl -s http://127.0.0.1:8797/r/registry.json | bun -e 'console.log(JSON.parse(await Bun.stdin.text()).items.map(i=>i.name).join(" "))'` lists the item names. On 2026-12-02 there were 16: `feedback-system`, the six components, and nine blocks.
- **Shared item.** `curl -s http://127.0.0.1:8797/r/feedback-system.json | bun -e 'const j=JSON.parse(await Bun.stdin.text());console.log(j.files.length,j.registryDependencies,j.dependencies)'` prints `17 [ "button", "textarea", "label" ] [ "lucide-react" ]`. One widget file plus these 17 is the "View all 18 files" count on a component page. Comparing the paths with `packages/widgets/src` proves the build is current.
- **A block.** `curl -s http://127.0.0.1:8797/r/floating-feedback.json | bun -e 'const j=JSON.parse(await Bun.stdin.text());console.log(j.type,j.files.length,j.registryDependencies)'` prints `registry:block 1` and a list starting with `".../r/feedback-form.json"`, then `"button"`, `"popover"` and `"sheet"`.
- **Missing item.** `curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8797/r/nope.json` prints `404`.
- **Install into a host.** `bun run check-registry > "$EV/registry/check-registry.log" 2>&1` runs a temporary shadcn build, copies every registry file into a temporary host project, and type-checks it there with host examples. Run it while the site is up; it doesn't touch the run's ports. Exit code `0` and "Registry staging and temporary build are valid." prove the install.
- **Proof.** Save the headers, the parsed fields and the check-registry output under `registry/` in the evidence directory.

## Gotchas

- `registryDependencies` always point at the production registry, so a real `shadcn add` from the local Worker still pulls `feedback-system` from production. Use `check-registry` to prove the local output, and compare `feedback-system.json` by hand.
- CORS is not applied. On 2026-12-02 local responses carried no `Access-Control-Allow-Origin` header, even with an `Origin` request header, and an `OPTIONS` preflight returned `405` (production behaved the same on 2026-11-03). The probable cause: Cloudflare serves files in `public/` before the Worker's Hono `cors()` middleware runs. The shadcn CLI is unaffected; browser-based clients fetching cross-origin are. Check for `access-control-allow-origin` before claiming browser access works.
- `curl -I` sends HEAD. Use `curl -s -D - -o /dev/null` to see the GET headers.
- `launch --registry` rewrites the ignored `apps/registry/public/r/`. That's expected.
