#!/usr/bin/env bash
# Scenario 3, Next: default create-next-app (Tailwind v4), shadcn init (defaults), feedback pulls deps; delete button.tsx; restore; browser.
. "$(dirname "$0")/../common/env.sh"; E="$EVID/s3-shadcn-initialised-missing-deps"; mkdir -p "$E/s3-next"; A="$APPS/s3-next"; P="$(dirname "$0")"; CM="$P/../common"
bash "$CM/make-next.sh" s3-next v4 > "$E/s3-next/make.log" 2>&1
bash "$CM/snapshot.sh" "$A" "$E/s3-next/tree-0-pre-init.txt"
bash "$CM/pty-add.sh" "$A" s3-next.init init | tail -1
bash "$CM/snapshot.sh" "$A" "$E/s3-next/tree-1-after-init.txt"; diff "$E/s3-next/tree-0-pre-init.txt" "$E/s3-next/tree-1-after-init.txt" > "$E/s3-next/tree-diff-init.diff"; cat "$E/s3-next/tree-diff-init.diff"
echo "components/ui after init:"; ls "$A/components/ui" 2>/dev/null || echo "(none)"
bash "$CM/pty-add.sh" "$A" s3-next.feedback add "$REG/feedback.json" | tail -1
bash "$CM/snapshot.sh" "$A" "$E/s3-next/tree-2-after-feedback.txt"; diff "$E/s3-next/tree-1-after-init.txt" "$E/s3-next/tree-2-after-feedback.txt" > "$E/s3-next/tree-diff-feedback.diff"; cat "$E/s3-next/tree-diff-feedback.diff"
node "$P/demo.mjs" "$A" next @/components/ui/feedback - -
bash "$CM/check.sh" "$A" s3-next.fb | tail -1
echo "=== delete components/ui/button.tsx"; cp "$A/components/ui/button.tsx" "$LOGS/s3-next.button.tsx.bak"; rm "$A/components/ui/button.tsx"
bash "$CM/check.sh" "$A" s3-next.nobutton | tail -1
grep -iE "error|can't resolve|module not found" "$LOGS/s3-next.nobutton.build.log" | head -6 | tee "$E/s3-next/build-after-button-deleted.txt"
echo "=== restore: shadcn add button"; bash "$CM/pty-add.sh" "$A" s3-next.restore-button add button | tail -1
bash "$CM/check.sh" "$A" s3-next.restored | tail -1
bash "$CM/snapshot.sh" "$A" "$E/s3-next/tree-3-after-restore.txt"
bash "$CM/serve.sh" "$A" $((VI_PORT_BASE+3)) s3-next; for i in $(seq 1 20); do curl -s -o /dev/null http://127.0.0.1:$((VI_PORT_BASE+3))/ && break; sleep 2; done
node "$P/browse.mjs" http://127.0.0.1:$((VI_PORT_BASE+3))/ "$E/s3-next" s3-next-browse 2>&1 | tail -1
bash "$CM/stop.sh" s3-next
echo DONE
