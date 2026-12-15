#!/usr/bin/env bash
# Scenario 7, Vite: React 18 + Tailwind v3 (postcss), then shadcn init (defaults) and feedback. Typecheck, demo, build, browse, probe.
. "$(dirname "$0")/../common/env.sh"; P="$(dirname "$0")"; CM="$P/../common"; E="$EVID/s7-tailwind3-react18/s7-vite"; A="$APPS/s7-vite"; mkdir -p "$E"
bash "$CM/make-vite.sh" s7-vite v3 18 > "$E/make.log" 2>&1; cat "$E/make.log" | tail -4
node "$CM/vite-alias.mjs" "$A" | tee "$E/alias.log"
bash "$CM/snapshot.sh" "$A" "$E/tree-0-pre.txt"
bash "$CM/pty-add.sh" "$A" s7-vite.init init | tail -1
bash "$CM/snapshot.sh" "$A" "$E/tree-1-after-init.txt"; diff "$E/tree-0-pre.txt" "$E/tree-1-after-init.txt" > "$E/tree-diff-init.diff"; cat "$E/tree-diff-init.diff"
bash "$CM/pty-add.sh" "$A" s7-vite.feedback add "$REG/feedback.json" | tail -1
bash "$CM/snapshot.sh" "$A" "$E/tree-2-after-feedback.txt"; diff "$E/tree-1-after-init.txt" "$E/tree-2-after-feedback.txt" > "$E/tree-diff-feedback.diff"; cat "$E/tree-diff-feedback.diff"
bash "$CM/pty-add.sh" "$A" s7-vite.survey add "$REG/survey.json" | tail -1
bash "$CM/pty-add.sh" "$A" s7-vite.wth add "$REG/was-this-helpful.json" | tail -1
node "$P/demo.mjs" "$A" vite @/components/ui/feedback @/components/ui/survey @/components/sentimeter/blocks/was-this-helpful
bash "$CM/check.sh" "$A" s7-vite.full | tail -1; grep "error TS" "$LOGS/s7-vite.full.tsc.log" | sort -u | head -8 | tee "$E/tsc-errors.txt"
bash "$P/rebrowse.sh" "$A" $((VI_PORT_BASE+0)) s7-vite "$E"
echo DONE
