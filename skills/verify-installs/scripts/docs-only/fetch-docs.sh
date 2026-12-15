#!/usr/bin/env bash
# Usage: fetch-docs.sh <site-base-url>   e.g. http://127.0.0.1:3107
# Snapshots what a docs-only agent may read into $VI_DIR/docs: /llms.txt plus every Markdown page it links, with the
# production origin in the links rewritten to the local site. The agent reads only this folder and the site itself.
. "$(dirname "$0")/../common/env.sh"
base="${1:?site base url}"; out="$VI_DIR/docs"; mkdir -p "$out"
curl -fsS "$base/llms.txt" -o "$out/llms.raw.txt" || { echo "cannot fetch $base/llms.txt" >&2; exit 1; }
sed "s#https://try-sentimeter.vercel.app#$base#g" "$out/llms.raw.txt" > "$out/llms.txt"; rm "$out/llms.raw.txt"
grep -o "$base[^)]*/markdown" "$out/llms.txt" | sort -u | while read -r url; do
  slug=$(echo "$url" | sed -E "s#^$base/components/(patterns/)?##; s#/markdown\$##")
  curl -fsS "$url" -o "$out/$slug.md" && echo "ok $slug" || echo "FAIL $url"
done
# Getting Started has no Markdown route (404); the agent may read its HTML page.
curl -fsS "$base/components/getting-started" -o "$out/getting-started.html" && echo "ok getting-started (html)"
ls "$out" | wc -l | xargs echo "files in $out:"
