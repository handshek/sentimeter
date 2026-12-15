#!/usr/bin/env bash
# Usage: check.sh <app-dir> <label>  -- runs the app's typecheck and production build, logs both, prints a summary.
. "$(dirname "$0")/env.sh"
app="$1"; label="$2"; cd "$app" || exit 2
pm=$(node -e 'const p=require("./package.json");console.log(p.packageManager||"")' 2>/dev/null)
if [ -f bun.lock ] || [ -f bun.lockb ]; then RUN="bun run"; TSC="bunx tsc"; else RUN="npm run"; TSC="npx tsc"; fi
if [ -f tsconfig.app.json ]; then TSCARGS="--noEmit -p tsconfig.app.json"; else TSCARGS="--noEmit"; fi
echo "== tsc $TSCARGS" | tee "$LOGS/$label.tsc.log"
$TSC $TSCARGS </dev/null >> "$LOGS/$label.tsc.log" 2>&1; tc=$?; echo "[exit $tc]" | tee -a "$LOGS/$label.tsc.log"
echo "== $RUN build" | tee "$LOGS/$label.build.log"
$RUN build </dev/null >> "$LOGS/$label.build.log" 2>&1; bc=$?; echo "[exit $bc]" | tee -a "$LOGS/$label.build.log"
echo "tsc=$tc build=$bc (logs: $LOGS/$label.tsc.log, $LOGS/$label.build.log)"
