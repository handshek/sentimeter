#!/usr/bin/env bash
# Scenario 3, Vite: Tailwind v4 + shadcn initialised (defaults), then feedback pulls its deps; then delete button.tsx and check.
. "$(dirname "$0")/../common/env.sh"; E="$EVID/s3-shadcn-initialised-missing-deps"; mkdir -p "$E/s3-vite"; A="$APPS/s3-vite"
bash "$(dirname "$0")/../common/make-vite.sh" s3-vite v4 19 > "$E/s3-vite/make.log" 2>&1
node "$(dirname "$0")/../common/vite-alias.mjs" "$A" | tee "$E/s3-vite/alias.log"
bash "$(dirname "$0")/../common/snapshot.sh" "$A" "$E/s3-vite/tree-0-pre-init.txt"
bash "$(dirname "$0")/../common/pty-add.sh" "$A" s3-vite.init init | tail -1
bash "$(dirname "$0")/../common/snapshot.sh" "$A" "$E/s3-vite/tree-1-after-init.txt"
diff "$E/s3-vite/tree-0-pre-init.txt" "$E/s3-vite/tree-1-after-init.txt" > "$E/s3-vite/tree-diff-init.diff"; echo "init tree diff:"; cat "$E/s3-vite/tree-diff-init.diff"
echo "components/ui after init:"; ls "$A/src/components/ui" 2>/dev/null || echo "(none)"
bash "$(dirname "$0")/../common/pty-add.sh" "$A" s3-vite.feedback add "$REG/feedback.json" | tail -1
bash "$(dirname "$0")/../common/snapshot.sh" "$A" "$E/s3-vite/tree-2-after-feedback.txt"
diff "$E/s3-vite/tree-1-after-init.txt" "$E/s3-vite/tree-2-after-feedback.txt" > "$E/s3-vite/tree-diff-feedback.diff"; echo "feedback tree diff:"; cat "$E/s3-vite/tree-diff-feedback.diff"
echo "=== check with feedback only"; bash "$(dirname "$0")/../common/check.sh" "$A" s3-vite.fb | tail -1
echo "=== delete components/ui/button.tsx (per brief)"; cp "$A/src/components/ui/button.tsx" "$LOGS/s3-vite.button.tsx.bak"; rm "$A/src/components/ui/button.tsx"
bash "$(dirname "$0")/../common/check.sh" "$A" s3-vite.nobutton | tail -1
grep -E "error TS" "$LOGS/s3-vite.nobutton.tsc.log" | head -6 | tee "$E/s3-vite/tsc-after-button-deleted.txt"
grep -iE "error|Could not resolve|failed" "$LOGS/s3-vite.nobutton.build.log" | head -6 | tee "$E/s3-vite/build-after-button-deleted.txt"
echo "=== vite build only (no tsc), to see the runtime-level error"; (cd "$A" && npx vite build </dev/null > "$LOGS/s3-vite.nobutton.vitebuild.log" 2>&1; echo "[exit $?]" >> "$LOGS/s3-vite.nobutton.vitebuild.log"); grep -iE "error|resolve|\[exit" "$LOGS/s3-vite.nobutton.vitebuild.log" | head -6 | tee "$E/s3-vite/vite-build-after-button-deleted.txt"
echo DONE
