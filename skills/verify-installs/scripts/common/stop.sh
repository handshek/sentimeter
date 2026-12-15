#!/usr/bin/env bash
# Usage: stop.sh <label>  -- stops one process this run started (by recorded PID group), never by name
. "$(dirname "$0")/env.sh"
exec "$VI" stop "$VI_KIND" --label "$1"
