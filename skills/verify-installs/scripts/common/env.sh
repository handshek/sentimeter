#!/usr/bin/env bash
# Shared paths for the install scripts. Source it after: eval "$(skills/verify-installs/scripts/vi.mjs env <kind>)"
: "${VI_DIR:?run: eval \"\$(skills/verify-installs/scripts/vi.mjs env <kind>)\" first}"
SCR="$VI_DIR"; APPS="$VI_APPS"; EVID="$VI_EVID"; LOGS="$VI_LOGS"; REG="$VI_REGISTRY"
VI="$VI_SCRIPTS/vi.mjs"
mkdir -p "$APPS" "$EVID" "$LOGS"
