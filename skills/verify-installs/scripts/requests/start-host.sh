#!/usr/bin/env bash
# Usage: start-host.sh <next|vite>   -- starts the logging backend and the host, both recorded by vi.mjs (stop with vi.mjs stop requests)
. "$(dirname "$0")/../common/env.sh"
fw="$1"; HERE="$(cd "$(dirname "$0")" && pwd)"; app="$APPS/$fw-app"
if [ "$fw" = next ]; then APP=$((VI_PORT_BASE+1)); API=$((VI_PORT_BASE+4)); else APP=$((VI_PORT_BASE+3)); API=$((VI_PORT_BASE+2)); fi
mkdir -p "$EVID/logs"
"$VI" run requests --label "backend-$fw" --port "$API" --env "PORT=$API,LOG=$EVID/logs/$fw-requests.jsonl" -- node "$HERE/backend.mjs" || exit 1
if [ "$fw" = next ]; then "$VI" serve requests --app "$app" --port "$APP" --label "host-$fw"
else "$VI" run requests --label "host-$fw" --port "$APP" --cwd "$app" -- "$app/node_modules/.bin/vite"; fi
