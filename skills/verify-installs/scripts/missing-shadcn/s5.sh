#!/usr/bin/env bash
# Scenario 5: non-default components.json aliases (ui at @/shared/ui, utils at @/shared/lib/utils, components at @/shared/components).
# Vite: Tailwind v4 + src/ layout; Next: default create-next-app (src/ not used, App Router). Init first, then edit aliases, then add feedback.
. "$(dirname "$0")/../common/env.sh"; P="$(dirname "$0")"; CM="$P/../common"; E="$EVID/s5-custom-aliases"; mkdir -p "$E/s5-vite" "$E/s5-next"
set_aliases() { node -e '
const fs=require("fs"); const f="components.json"; const j=JSON.parse(fs.readFileSync(f,"utf8"));
j.aliases={components:"@/shared/components", utils:"@/shared/lib/utils", ui:"@/shared/ui", lib:"@/shared/lib", hooks:"@/shared/hooks"};
fs.writeFileSync(f, JSON.stringify(j,null,2)+"\n"); console.log("aliases now:", JSON.stringify(j.aliases));'; }
# ---- Vite
bash "$CM/make-vite.sh" s5-vite v4 19 > "$E/s5-vite/make.log" 2>&1; node "$CM/vite-alias.mjs" "$APPS/s5-vite" > "$E/s5-vite/alias.log"
bash "$CM/snapshot.sh" "$APPS/s5-vite" "$E/s5-vite/tree-0-pre.txt"
(cd "$APPS/s5-vite" && bash "$CM/pty-add.sh" "$APPS/s5-vite" s5-vite.init init | tail -1)
(cd "$APPS/s5-vite" && set_aliases) | tee "$E/s5-vite/aliases-edit.log"
bash "$CM/pty-add.sh" "$APPS/s5-vite" s5-vite.feedback add "$REG/feedback.json" | tail -1
bash "$CM/snapshot.sh" "$APPS/s5-vite" "$E/s5-vite/tree-1-after-feedback.txt"; diff "$E/s5-vite/tree-0-pre.txt" "$E/s5-vite/tree-1-after-feedback.txt" > "$E/s5-vite/tree-diff.diff"; cat "$E/s5-vite/tree-diff.diff"
echo "--- imports in installed feedback.tsx (vite):"; grep -n "^import" "$APPS/s5-vite/src/shared/ui/feedback.tsx" 2>/dev/null | tee "$E/s5-vite/feedback-imports.txt" || echo "feedback not at src/shared/ui"
bash "$CM/check.sh" "$APPS/s5-vite" s5-vite.fb | tail -1
# ---- Next
bash "$CM/make-next.sh" s5-next v4 > "$E/s5-next/make.log" 2>&1; bash "$CM/snapshot.sh" "$APPS/s5-next" "$E/s5-next/tree-0-pre.txt"
bash "$CM/pty-add.sh" "$APPS/s5-next" s5-next.init init | tail -1
(cd "$APPS/s5-next" && set_aliases) | tee "$E/s5-next/aliases-edit.log"
bash "$CM/pty-add.sh" "$APPS/s5-next" s5-next.feedback add "$REG/feedback.json" | tail -1
bash "$CM/snapshot.sh" "$APPS/s5-next" "$E/s5-next/tree-1-after-feedback.txt"; diff "$E/s5-next/tree-0-pre.txt" "$E/s5-next/tree-1-after-feedback.txt" > "$E/s5-next/tree-diff.diff"; cat "$E/s5-next/tree-diff.diff"
echo "--- imports in installed feedback.tsx (next):"; grep -n "^import" "$APPS/s5-next/src/shared/ui/feedback.tsx" "$APPS/s5-next/shared/ui/feedback.tsx" 2>/dev/null | tee "$E/s5-next/feedback-imports.txt"
echo DONE
