#!/usr/bin/env bash
# Usage: [VI_NEXT=14] make-next.sh <app> <tailwind: v4|none>  -- fresh Next.js App Router app, npm, no git init.
# VI_NEXT picks the create-next-app version (default latest). create-next-app@14 with --tailwind gives Tailwind v3 and React 18.
. "$(dirname "$0")/env.sh"
app="$1"; tw="$2"; dir="$APPS/$app"
[ -e "$dir" ] && { echo "exists: $dir" >&2; exit 1; }
flags=(--ts --app --no-src-dir --import-alias "@/*" --use-npm --no-eslint --disable-git --yes)
if [ "$tw" = none ]; then flags+=(--no-tailwind); else flags+=(--tailwind); fi
cd "$APPS" || exit 2
echo "\$ npx create-next-app@${VI_NEXT:-latest} $app ${flags[*]}"
npx --yes create-next-app@${VI_NEXT:-latest} "$app" "${flags[@]}" </dev/null 2>&1 | tail -15
cd "$dir" && node -e 'const p=require("./package.json");console.log("next",p.dependencies.next,"react",p.dependencies.react)'
