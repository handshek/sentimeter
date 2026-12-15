#!/usr/bin/env bash
# Usage: install-all.sh <app-dir> <npx|bunx>
# Runs the documented install command for each of the 12 registry items, exactly as the docs print it, with stdin closed
# (the way an agent runs it). One log per item under $VI_LOGS, exit code printed. Emoji, Like/Dislike, Star and NPS
# share feedback.json, so 12 items cover all 15 widgets.
. "$(dirname "$0")/../common/env.sh"
app="$1"; R="${2:-npx}"; name=$(basename "$app")
[ "$R" = bunx ] && RUN=(bunx --bun shadcn@latest) || RUN=(npx shadcn@latest)
cd "$app" || exit 2
for n in feedback survey feedback-form response-feedback toast-feedback selection-feedback floating-feedback report-problem error-feedback was-this-helpful after-task-rating cancel-flow-survey; do
  echo "### ${RUN[*]} add $REG/$n.json"
  "${RUN[@]}" add "$REG/$n.json" < /dev/null > "$LOGS/$name-install-$n.log" 2>&1; echo "exit=$?"
  tail -8 "$LOGS/$name-install-$n.log"
done
