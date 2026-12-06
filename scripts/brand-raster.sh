#!/usr/bin/env bash
# Renders the favicon PNGs and the social card from brand/ into public/.
set -euo pipefail
cd "$(dirname "$0")/.."

for size in 16 32 48; do
  rsvg-convert -w "$size" -h "$size" brand/favicon.svg -o "public/favicon-$size.png"
done

rsvg-convert -w 420 -h 420 brand/app-tile.svg -o /tmp/autark8s-tile.png
magick -size 1200x630 xc:'#090b0e' /tmp/autark8s-tile.png -gravity center -composite public/og-image.png
rm /tmp/autark8s-tile.png
