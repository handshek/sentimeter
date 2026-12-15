#!/usr/bin/env bash
# Usage: setup-host.sh <next|vite>
# Builds the requests host under $VI_APPS/<fw>-app: a real host, all 12 registry items, lab.tsx wired to /api/feedback,
# and /api proxied to the logging backend. Next is built and served (production); Vite runs its dev server (StrictMode).
# Ports (offsets of $VI_PORT_BASE): next app +1, vite backend +2, vite app +3, next backend +4.
. "$(dirname "$0")/../common/env.sh"
fw="$1"; HERE="$(cd "$(dirname "$0")" && pwd)"; name="$fw-app"; app="$APPS/$name"
if [ "$fw" = next ]; then APP=$((VI_PORT_BASE+1)); API=$((VI_PORT_BASE+4)); else APP=$((VI_PORT_BASE+3)); API=$((VI_PORT_BASE+2)); fi
[ -d "$app" ] || bash "$HERE/../common/new-host.sh" "$name" "$fw" all || exit 1
errfile="$app/app/error.tsx"; [ "$fw" = next ] || errfile="$app/src/app/error.tsx"
node "$HERE/patch-error.mjs" "$errfile" || exit 1
if [ "$fw" = next ]; then
  cp "$HERE/lab.tsx" "$app/components/lab.tsx"; cp "$HERE/host/next/host.tsx" "$app/components/host.tsx"; cp "$HERE/host/next/page.tsx" "$app/app/page.tsx"
  mkdir -p "$app/app/boom"; cp "$HERE/host/next/boom-page.tsx" "$app/app/boom/page.tsx"
  # keep the config create-next-app wrote (it carries the Tailwind loader); only add the /api rewrite
  node "$HERE/add-rewrite.mjs" "$app/next.config.ts" "$API" || exit 1
  (cd "$app" && npx tsc --noEmit < /dev/null > "$LOGS/$name-tsc.log" 2>&1; echo "tsc exit=$?"; npm run build < /dev/null > "$LOGS/$name-build.log" 2>&1; code=$?; echo "build exit=$code"; [ $code -eq 0 ]) || exit 1
else
  cp "$HERE/lab.tsx" "$app/src/components/lab.tsx"; cp "$HERE/host/vite/app.tsx" "$app/src/App.tsx"
  cat > "$app/vite.config.ts" <<TS
import path from "node:path"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "vite"
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  server: { port: $APP, strictPort: true, host: "127.0.0.1", proxy: { "/api": "http://127.0.0.1:$API" } },
})
TS
  (cd "$app" && bunx tsc --noEmit -p tsconfig.app.json < /dev/null > "$LOGS/$name-tsc.log" 2>&1; echo "tsc exit=$?")
fi
echo "host ready: $app (app :$APP, backend :$API)"
