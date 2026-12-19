#!/usr/bin/env bash
# Renders the favicon PNGs and the social card from brand/ into public/.
set -euo pipefail
cd "$(dirname "$0")/.."

for size in 16 32 48; do
  rsvg-convert -w "$size" -h "$size" brand/favicon.svg -o "public/favicon-$size.png"
done

bun scripts/render-og.ts
