#!/usr/bin/env bash
# Usage: rebrowse.sh <app-dir> <port> <label> <evidence-dir>  -- serves the app's production build, browses it, stops the server.
. "$(dirname "$0")/../common/env.sh"
app="$1"; port="$2"; label="$3"; out="$4"
bash "$(dirname "$0")/../common/serve.sh" "$app" "$port" "$label" >/dev/null
for i in $(seq 1 25); do curl -s -o /dev/null "http://127.0.0.1:$port/" && break; sleep 2; done
node "$(dirname "$0")/browse.mjs" "http://127.0.0.1:$port/" "$out" "$label" 2>&1 | tail -1
bash "$(dirname "$0")/../common/stop.sh" "$label"
