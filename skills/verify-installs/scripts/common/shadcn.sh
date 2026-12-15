#!/usr/bin/env bash
# Usage: shadcn.sh <app-dir> <log-name> <shadcn args...>
# Runs the shadcn CLI the way the docs do: bunx for bun apps (bun.lock), npx for npm apps. Logs full output and the exit code.
. "$(dirname "$0")/env.sh"
app="$1"; name="$2"; shift 2
cd "$app" || exit 2
if [ -f bun.lock ]; then runner="bunx"; else runner="npx --yes"; fi
{ echo "\$ cd $app"; echo "\$ $runner shadcn@latest $*"; } > "$LOGS/$name.log"
$runner shadcn@latest "$@" </dev/null >> "$LOGS/$name.log" 2>&1
code=$?
echo "[exit $code]" >> "$LOGS/$name.log"
cat "$LOGS/$name.log"
exit $code
