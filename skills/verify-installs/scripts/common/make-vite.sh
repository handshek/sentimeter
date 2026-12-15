#!/usr/bin/env bash
# Usage: make-vite.sh <app> <tailwind: none|v4|v3> <react: 19|18>
# Fresh Vite react-ts app managed by bun. Tailwind and React versions are changed after create.
. "$(dirname "$0")/env.sh"
app="$1"; tw="$2"; react="$3"; dir="$APPS/$app"
[ -e "$dir" ] && { echo "exists: $dir" >&2; exit 1; }
cd "$APPS" || exit 2
echo "\$ bun create vite@latest $app --template react-ts"
bun create vite@latest "$app" --template react-ts </dev/null 2>&1 | tail -15
cd "$dir" || exit 2
echo "\$ bun install"; bun install </dev/null 2>&1 | tail -3
if [ "$react" = 18 ]; then
  echo "\$ bun add react@18 react-dom@18 && bun add -d @types/react@18 @types/react-dom@18"
  bun add react@18 react-dom@18 </dev/null 2>&1 | tail -2
  bun add -d @types/react@18 @types/react-dom@18 </dev/null 2>&1 | tail -2
fi
case "$tw" in
  v4)
    echo "\$ bun add tailwindcss @tailwindcss/vite"; bun add tailwindcss @tailwindcss/vite </dev/null 2>&1 | tail -2
    cat > vite.config.ts <<'TS'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({ plugins: [react(), tailwindcss()] })
TS
    printf '@import "tailwindcss";\n' | cat - src/index.css > src/index.css.new && mv src/index.css.new src/index.css ;;
  v3)
    echo "\$ bun add -d tailwindcss@3 postcss autoprefixer"; bun add -d tailwindcss@3 postcss autoprefixer </dev/null 2>&1 | tail -2
    cat > tailwind.config.js <<'JS'
/** @type {import('tailwindcss').Config} */
export default { content: ['./index.html', './src/**/*.{ts,tsx}'], theme: { extend: {} }, plugins: [] }
JS
    cat > postcss.config.js <<'JS'
export default { plugins: { tailwindcss: {}, autoprefixer: {} } }
JS
    printf '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n' | cat - src/index.css > src/index.css.new && mv src/index.css.new src/index.css ;;
  none) : ;;
esac
echo "created $dir"; node -e 'const p=require("./package.json");console.log("react",p.dependencies.react,"vite",p.devDependencies.vite)' 2>/dev/null
