#!/usr/bin/env bash
# Usage: setup-host.sh
# The a11y host: Next.js App Router + npm, Tailwind v4, all 12 registry items, 16 routes /w/<name>, /boom (real error boundary),
# POST /api/feedback (stores the payload after 1.5 s so the sending state is observable) and POST /api/fail {on} (forces 500).
# Production build served on $VI_PORT_BASE (a11y: 4150). The installed Error page only logs, so its sendReport is patched to POST.
. "$(dirname "$0")/../common/env.sh"
HERE="$(cd "$(dirname "$0")" && pwd)"; name=app; app="$APPS/$name"
[ -d "$app" ] || bash "$HERE/../common/new-host.sh" "$name" next all || exit 1
cp "$app/app/error.tsx" "$EVID/error.installed-original.tsx"
node "$HERE/../docs-only/patch-error.mjs" "$app/app/error.tsx"
cp -R "$HERE/host/app/." "$app/app/"
cd "$app" && npx tsc --noEmit < /dev/null > "$LOGS/a11y-tsc.log" 2>&1; echo "tsc exit=$?"
npm run build < /dev/null > "$LOGS/a11y-build.log" 2>&1; echo "build exit=$?"
