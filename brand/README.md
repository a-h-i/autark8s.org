# brand

The autark8s identity: a wordmark with the 8 in forged copper, the single 8 for
small sizes, and the Obsidian + Forged Copper tokens underneath. `index.html` is the
specimen: it shows every asset at the sizes it is used, on both surfaces. It is
`noindex` and linked from nowhere.

## Files

| File                      | What it is                                                                                                                                                                      |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `wordmark-dark.svg`       | `autark8s`, outlined, neutral `#F4F4F5` with the 8 in `#E07A38`.                                                                                                                |
| `wordmark-light.svg`      | Same on paper: `#18181B` with the 8 in `#C2410C`.                                                                                                                               |
| `wordmark-mono.svg`       | Single colour, `currentColor`, for print, CLI and badges. Use it as a CSS mask.                                                                                                 |
| `favicon.svg`             | The 8 alone on an obsidian tile (`--bg-elevated`), copper glyph; 64 units with a 12% inset. One favicon for light and dark browser chrome.                                      |
| `app-tile.svg`            | 512 unit launcher tile, obsidian, with the full wordmark.                                                                                                                       |
| `app-tile-light.svg`      | 512 unit launcher tile, paper, with the full wordmark.                                                                                                                          |
| `tokens.css`              | Colour, type, space, shape, focus and motion custom properties, dark and light. The single source of the tokens.                                                                |
| `fonts.css`               | `@font-face` declarations for the three self-hosted families.                                                                                                                   |
| `fonts/`                  | Space Grotesk, Inter and JetBrains Mono as latin WOFF2, each with its OFL licence.                                                                                              |
| `tools/build-wordmark.py` | Regenerates the outlined assets from `fonts/space-grotesk.woff2`. Needs `fonttools` and `brotli`: `uv run --with fonttools --with brotli python brand/tools/build-wordmark.py`. |
| `index.html`              | The specimen page.                                                                                                                                                              |

## The package

This folder is the npm package [`@autark8s/brand`](https://www.npmjs.com/package/@autark8s/brand).
Installing it needs no token. The package adds two files to the folder:

- `tokens.json`: the tokens of `tokens.css` for programs that don't read CSS. `dark` and
  `light` each hold every token, named without the leading dashes
  (`{"dark": {"accent-primary": "#e07a38", …}, "light": {…}}`). A value is the CSS text,
  so `focus-ring` still refers to other tokens with `var()`.
- `LICENSE`: MPL-2.0, for everything but the fonts, which are under the OFL files beside them.

A change to any file here needs a new `version` in `package.json`; CI fails without it, and
merging to `main` publishes it:

- **Major:** a file or token is removed or renamed.
- **Minor:** a file or token is added, or the identity changes: a colour, a font, the wordmark.
- **Patch:** anything else, such as formatting or this README.

## The wordmark

Space Grotesk Bold (wght 700) at 100 units, tracking −0.03em, outlined to paths so
nothing depends on the font loading. The 8 is optically kerned into the word:
−36 units after the k, −15 before the s. The 8 carries the copper; no other letter
does, and there is no symbol beside the name.

Ink box 397.3 × 72.8 units.

## Sizes

- **16 px tall and up** — the full wordmark, nav bars included.
- **Below 16 px tall**, and every icon slot (tab, dock, launcher, avatar) — the 8
  alone on its tile.
- **128 px and up** for the app tile; below that the slot uses the 8 on the same
  tile.
- Never the wordmark and the 8 in one lockup: the 8 is a letter of the wordmark,
  not a second mark.

## Colour rules

- Chrome is monochrome; copper is the only accent and marks actions, links and the
  brand.
- `--status-*` is for live state, checks and alerts only, never decoration.
- `--cluster-*` and `--host-substrate` are for diagrams, cluster badges and
  telemetry. They avoid green, amber, red and copper so a cluster never reads as a
  status or a link, and a cluster's colour is always shown with its name.
- `--border-subtle` and `--border-strong` are decorative. A form control's edge
  uses `--border-control`, which holds 3:1 against every surface.
