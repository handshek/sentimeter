#!/usr/bin/env bash
# Usage: pty-add.sh <app-dir> <label> <shadcn args...>
# Runs the docs' command (bunx for bun apps, npx for npm apps) in a real pty. Answers "y" to the components.json prompt
# and takes the CLI default (Enter) for any other prompt after 4s of silence. Full transcript: logs/<label>.pty.log
. "$(dirname "$0")/env.sh"
app="$1"; label="$2"; shift 2
if [ -f "$app/bun.lock" ]; then runner="bunx"; else runner="npx --yes"; fi
echo "\$ cd $app && $runner shadcn@latest $* (pty; y to components.json prompt; defaults otherwise)" > "$LOGS/$label.pty.summary"
python3 "$(dirname "$0")/ptyrun.py" --cwd "$app" --log "$LOGS/$label.pty.log" --answer 'Proceed\?.*\(Y/n\)=>y\r' --idle-enter 4 --timeout 900 -- $runner shadcn@latest "$@" >> "$LOGS/$label.pty.summary" 2>&1
cat "$LOGS/$label.pty.summary"
