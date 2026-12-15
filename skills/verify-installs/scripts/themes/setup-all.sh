#!/usr/bin/env bash
# Usage: setup-all.sh [parallel=3]  -- builds one app per preset in $VI_DIR/presets.json (copied from the skill's list if absent)
. "$(dirname "$0")/../common/env.sh"
HERE="$(cd "$(dirname "$0")" && pwd)"
[ -f "$VI_DIR/presets.json" ] || cp "$HERE/presets.json" "$VI_DIR/presets.json"
node -e 'for (const p of require(process.argv[1])) console.log(p.id, p.code, p.base)' "$VI_DIR/presets.json" \
  | xargs -P "${1:-3}" -L1 "$HERE/setup-app.sh"
