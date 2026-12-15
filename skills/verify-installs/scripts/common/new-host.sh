#!/usr/bin/env bash
# Usage: new-host.sh <app-name> <next|vite> [items: all | a,b,c | none]
# A fresh host the way a user has one: Next.js App Router + npm, or Vite React + bun, both Tailwind v4 / React 19,
# `shadcn init -d` (defaults, Base UI), then the documented `shadcn add <url>` once per registry item with stdin closed.
# VI_NEXT=14 makes the Next 14 + Tailwind 3 + React 18 host; VI_SHADCN_INIT=2.3.0 runs init with the older CLI (see features/docs-only.md).
# Items are registry names (feedback, survey, ...). Logs go to $VI_LOGS/<app-name>-*.log. Exit 0 only if every step passed.
. "$(dirname "$0")/env.sh"
name="$1"; fw="$2"; items="${3:-all}"; C="$(dirname "$0")"
ALL=feedback,survey,feedback-form,response-feedback,toast-feedback,selection-feedback,floating-feedback,report-problem,error-feedback,was-this-helpful,after-task-rating,cancel-flow-survey
[ "$items" = all ] && items="$ALL"
app="$APPS/$name"
if [ "$fw" = next ]; then
  bash "$C/make-next.sh" "$name" v4 > "$LOGS/$name-create.log" 2>&1 || { echo "create failed: $LOGS/$name-create.log"; exit 1; }
  RUN=(npx --yes shadcn@latest); INIT=(npx --yes "shadcn@${VI_SHADCN_INIT:-latest}")
else
  bash "$C/make-vite.sh" "$name" v4 19 > "$LOGS/$name-create.log" 2>&1 || { echo "create failed: $LOGS/$name-create.log"; exit 1; }
  node "$C/vite-alias.mjs" "$app" > "$LOGS/$name-alias.log" 2>&1
  RUN=(bunx --bun shadcn@latest); INIT=(bunx --bun "shadcn@${VI_SHADCN_INIT:-latest}")
fi
cd "$app" || exit 2
"${INIT[@]}" init -d < /dev/null > "$LOGS/$name-init.log" 2>&1; code=$?
echo "init exit=$code"; [ $code -eq 0 ] || { tail -8 "$LOGS/$name-init.log"; exit 1; }
[ "$items" = none ] && exit 0
fail=0
for n in ${items//,/ }; do
  "${RUN[@]}" add "$REG/$n.json" < /dev/null > "$LOGS/$name-add-$n.log" 2>&1; code=$?
  echo "add $n exit=$code"; [ $code -eq 0 ] || { fail=1; tail -5 "$LOGS/$name-add-$n.log"; }
done
exit $fail
