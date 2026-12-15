#!/usr/bin/env bash
# Usage: snapshot.sh <app-dir> <out-file>  -- sorted file list, excluding deps/build output and lockfiles
cd "$1" && find . \( -name node_modules -o -name .next -o -name dist -o -name .git -o -name '*.lock' -o -name 'package-lock.json' -o -name 'bun.lock' \) -prune -o -type f -print | sort > "$2"
