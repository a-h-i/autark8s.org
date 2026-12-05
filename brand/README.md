# brand

The autark8s identity: a wordmark with the 8 in forged copper, the single 8 for
small sizes, and the Obsidian + Forged Copper tokens underneath. `index.html` is a
throwaway specimen — open it to judge the assets at real sizes on both surfaces.
It is `noindex` and linked from nowhere.

## Files

| File | What it is |
|---|---|
| `wordmark-dark.svg` | `autark8s`, outlined, neutral `#F4F4F5` with the 8 in `#E07A38`. |
| `wordmark-light.svg` | Same on paper: `#18181B` with the 8 in `#C2410C`. |
| `wordmark-mono.svg` | Single colour, `currentColor`, for print, CLI and badges. Use it as a CSS mask. |
| `favicon.svg` | The 8 alone on an obsidian tile, copper glyph; 64 units with a 12% inset. |
| `favicon-light.svg` | The 8 on a paper tile, `#C2410C` glyph. |
| `app-tile.svg` | 512 unit launcher tile, obsidian, with the full wordmark. |
| `app-tile-light.svg` | 512 unit launcher tile, paper, with the full wordmark. |
| `tokens.css` | Colour, type, space, shape, focus and motion custom properties, dark and light. |
| `fonts.css` | `@font-face` declarations for the three self-hosted families. |
| `fonts/` | Space Grotesk, Inter and JetBrains Mono as latin WOFF2, each with its OFL licence. |
| `tools/build-wordmark.py` | Regenerates the outlined assets from `fonts/space-grotesk.woff2`. Needs `fonttools`. |
| `index.html` | The specimen page. |
| `2026-12-04-website-and-identity-design.md` | The design spec this package implements: identity, tokens, and the `autark8s.org` site structure. |

## The wordmark

Space Grotesk Bold (wght 700) at 100 units, tracking −0.03em, outlined to paths so
nothing depends on the font loading. The 8 is optically kerned into the word:
−36 units after the k, −15 before the s. The 8 carries the copper; no other letter
does, and there is no symbol beside the name.

Ink box 397.3 × 72.8 units.

## Sizes

- **48 px and up** — the full wordmark.
- **47 px and below**, and every icon slot (tab, dock, launcher, avatar) — the 8
  alone on its tile.
- **128 px and up** for the app tile; below that the tile falls apart and the 8 is
  used instead.
- Never the wordmark and the 8 in one lockup: the 8 is a letter of the wordmark,
  not a second mark.

## Not here yet

Wordmark subsetting (the SVGs are full outlines already), the PNG/ICO favicon
fallback set, and the `og-image` social card.
