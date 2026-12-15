#!/usr/bin/env bash
# Usage: serve.sh <app-dir> <port> <label>  -- production server (next start or vite preview) the run owns; stop with stop.sh <label>
. "$(dirname "$0")/env.sh"
exec "$VI" serve "$VI_KIND" --app "$1" --port "$2" --label "$3"
