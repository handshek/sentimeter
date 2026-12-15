#!/usr/bin/env bash
# Usage: setup-app.sh <preset-id> <preset-code> <radix|base>
# One Next.js host per preset: `shadcn init --preset`, every Sentimeter registry item, the gallery page, typecheck, build.
# Log: $VI_LOGS/<id>.log. A preset rewrites globals.css, fonts and every shadcn component, so each gets its own app.
. "$(dirname "$0")/../common/env.sh"
set -u
ID=$1; CODE=$2; BASE=$3; HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$APPS" || exit 2
{
  echo "== init $ID $CODE $BASE"; date
  [ -d "$ID" ] || npx -y shadcn@latest init --preset "$CODE" --template next --base "$BASE" --name "$ID" --no-monorepo -y </dev/null
  cd "$ID" || exit 2
  echo "== add"
  items=(feedback survey feedback-form response-feedback toast-feedback selection-feedback floating-feedback report-problem error-feedback was-this-helpful after-task-rating cancel-flow-survey)
  urls=(); for n in "${items[@]}"; do urls+=("$REG/$n.json"); done
  npx -y shadcn@latest add -y "${urls[@]}" </dev/null
  cp "$HERE/template/page.tsx" app/page.tsx
  echo "== tsc"; npx tsc --noEmit
  echo "== build"; npx next build
  echo "== done $ID"; date
} > "$LOGS/$ID.log" 2>&1
tail -3 "$LOGS/$ID.log"
