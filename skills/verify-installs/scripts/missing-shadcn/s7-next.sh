#!/usr/bin/env bash
# Scenario 7, Next: Next (create-next-app, npm) downgraded to React 18 and Tailwind v3 (Next 16 peer range allows react ^18.2).
. "$(dirname "$0")/../common/env.sh"; P="$(dirname "$0")"; CM="$P/../common"; E="$EVID/s7-tailwind3-react18/s7-next"; mkdir -p "$E"; A="$APPS/s7-next"
bash "$CM/make-next.sh" s7-next none > "$E/make.log" 2>&1
(cd "$A" && npm i react@18 react-dom@18 >/dev/null 2>&1 && npm i -D @types/react@18 @types/react-dom@18 >/dev/null 2>&1 && npm i -D tailwindcss@3 postcss autoprefixer >/dev/null 2>&1; echo "versions: $(node -p 'require("react/package.json").version') react, $(node -p 'require("tailwindcss/package.json").version') tailwind")
cat > "$A/tailwind.config.js" <<'JS'
/** @type {import('tailwindcss').Config} */
module.exports = { content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'], theme: { extend: {} }, plugins: [] }
JS
cat > "$A/postcss.config.js" <<'JS'
module.exports = { plugins: { tailwindcss: {}, autoprefixer: {} } }
JS
printf '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n' | cat - "$A/app/globals.css" > "$A/app/globals.css.new" && mv "$A/app/globals.css.new" "$A/app/globals.css"
bash "$CM/snapshot.sh" "$A" "$E/tree-0-pre.txt"
bash "$CM/pty-add.sh" "$A" s7-next.init init | tail -1
bash "$CM/snapshot.sh" "$A" "$E/tree-1-after-init.txt"; diff "$E/tree-0-pre.txt" "$E/tree-1-after-init.txt" > "$E/tree-diff-init.diff"; cat "$E/tree-diff-init.diff"
bash "$CM/pty-add.sh" "$A" s7-next.feedback add "$REG/feedback.json" | tail -1
bash "$CM/pty-add.sh" "$A" s7-next.survey add "$REG/survey.json" | tail -1
bash "$CM/pty-add.sh" "$A" s7-next.wth add "$REG/was-this-helpful.json" | tail -1
bash "$CM/snapshot.sh" "$A" "$E/tree-2-after-items.txt"; diff "$E/tree-1-after-init.txt" "$E/tree-2-after-items.txt" > "$E/tree-diff-items.diff"; cat "$E/tree-diff-items.diff"
node "$P/demo.mjs" "$A" next @/components/ui/feedback @/components/ui/survey @/components/sentimeter/blocks/was-this-helpful
bash "$CM/check.sh" "$A" s7-next.full | tail -1; grep -E "error" "$LOGS/s7-next.full.tsc.log" "$LOGS/s7-next.full.build.log" | sort -u | head -8 | tee "$E/errors.txt"
bash "$P/rebrowse.sh" "$A" $((VI_PORT_BASE+3)) s7-next "$E"
echo DONE
