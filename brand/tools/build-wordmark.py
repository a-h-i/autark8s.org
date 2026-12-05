#!/usr/bin/env python3
"""Build the autark8s wordmark assets from the Space Grotesk variable font."""
import pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen

SRC = "/home/ahi/repositories/autark8s.org/brand/fonts/space-grotesk.woff2"
OUT = pathlib.Path("/home/ahi/repositories/autark8s.org/brand")
WORD = "autark8s"
ACCENT = 6          # index of the 8
TRACKING = -0.03    # em
# optical kerning around the accent digit (font units at 1000 upm)
KERN = {"k8": -36, "8s": -15}
SIZE = 100          # wordmark is drawn at 100 units

N = "#F4F4F5"; C = "#E07A38"; NL = "#18181B"; CL = "#C2410C"
TILE = "#181C24"; TILE_B = "#2A303C"; PAPER = "#FAF9F6"; PAPER_B = "#E4E2DA"


def load():
    f = TTFont(SRC)
    f = instantiateVariableFont(f, {"wght": 700})
    return f


def glyph_paths(font, text):
    gs = font.getGlyphSet()
    cmap = font.getBestCmap()
    upm = font["head"].unitsPerEm
    s = SIZE / upm
    pen = 0.0
    out = []
    for i, ch in enumerate(text):
        name = cmap[ord(ch)]
        spen = SVGPathPen(gs)
        gs[name].draw(spen)
        bpen = BoundsPen(gs)
        gs[name].draw(bpen)
        out.append((ch, spen.getCommands(), pen, bpen.bounds))
        pen += gs[name].width + TRACKING * upm
        if i + 1 < len(text):
            pen += KERN.get(ch + text[i + 1], 0)
    return out, s


def build_wordmark(font):
    glyphs, s = glyph_paths(font, WORD)
    xs0 = min(p + b[0] for _, _, p, b in glyphs)
    xs1 = max(p + b[2] for _, _, p, b in glyphs)
    ys0 = min(b[1] for _, _, _, b in glyphs)
    ys1 = max(b[3] for _, _, _, b in glyphs)
    vx, vy = xs0 * s, -ys1 * s
    vw, vh = (xs1 - xs0) * s, (ys1 - ys0) * s

    def paths(color_of):
        return "".join(
            f'<path transform="translate({p:.3f} 0)" fill="{color_of(i)}" d="{d}"/>'
            for i, (_, d, p, _) in enumerate(glyphs))

    def doc(ink, accent):
        body = (f'<g transform="translate({-vx:.3f} {-vy:.3f}) scale({s:.6f} {-s:.6f})">'
                f'{paths(lambda i: accent if i == ACCENT else ink)}</g>')
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {vw:.3f} {vh:.3f}" '
                f'width="{vw:.0f}" height="{vh:.0f}" role="img" aria-label="autark8s">\n'
                f'  {body}\n</svg>\n')

    return doc, (vw, vh), -vx, -vy


def tile_doc(font, size, bg, border, ink, accent):
    doc, (vw, vh), ox, oy = build_wordmark(font)
    # wordmark drawn at 100 units; scale it to 78% of the tile width
    k = (size * 0.84) / vw
    tx = (size - vw * k) / 2
    ty = (size - vh * k) / 2
    glyphs, s = glyph_paths(font, WORD)
    xs0 = min(p + b[0] for _, _, p, b in glyphs)
    ys1 = max(b[3] for _, _, _, b in glyphs)
    body = "".join(
        f'<path transform="translate({p:.3f} 0)" fill="{accent if i == ACCENT else ink}" d="{d}"/>'
        for i, (_, d, p, _) in enumerate(glyphs))
    inner = (f'<g transform="translate({tx:.3f} {ty:.3f}) scale({k:.6f}) '
             f'translate({-xs0*s:.3f} {ys1*s:.3f}) scale({s:.6f} {-s:.6f})">{body}</g>')
    r = size * 0.219
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" '
            f'width="{size}" height="{size}" role="img" aria-label="autark8s">\n'
            f'  <rect x="1" y="1" width="{size-2}" height="{size-2}" rx="{r:.0f}" fill="{bg}" '
            f'stroke="{border}" stroke-width="2"/>\n'
            f'  {inner}\n</svg>\n')


def glyph_doc(font, ch, size, bg, ink, pad=0.12):
    """One glyph centred in a rounded tile."""
    gs = font.getGlyphSet()
    name = font.getBestCmap()[ord(ch)]
    spen = SVGPathPen(gs); gs[name].draw(spen)
    bpen = BoundsPen(gs); gs[name].draw(bpen)
    x0, y0, x1, y1 = bpen.bounds
    gw, gh = x1 - x0, y1 - y0
    avail = size * (1 - 2 * pad)
    s = avail / max(gw, gh)
    tx = (size - gw * s) / 2
    ty = (size - gh * s) / 2
    body = (f'<g transform="translate({tx:.3f} {ty:.3f}) scale({s:.6f} {-s:.6f}) '
            f'translate({-x0:.3f} {-y1:.3f})">'
            f'<path fill="{ink}" d="{spen.getCommands()}"/></g>')
    r = size * 0.219
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" '
            f'width="{size}" height="{size}" role="img" aria-label="autark8s">\n'
            f'  <rect x="0" y="0" width="{size}" height="{size}" rx="{r:.1f}" fill="{bg}"/>\n'
            f'  {body}\n</svg>\n')


def mono_doc(font):
    glyphs, s = glyph_paths(font, WORD)
    xs0 = min(p + b[0] for _, _, p, b in glyphs)
    xs1 = max(p + b[2] for _, _, p, b in glyphs)
    ys0 = min(b[1] for _, _, _, b in glyphs)
    ys1 = max(b[3] for _, _, _, b in glyphs)
    vx, vy = xs0 * s, -ys1 * s
    vw, vh = (xs1 - xs0) * s, (ys1 - ys0) * s
    body = "".join(f'<path transform="translate({p:.3f} 0)" fill="currentColor" d="{d}"/>'
                   for _, d, p, _ in glyphs)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {vw:.3f} {vh:.3f}" '
            f'width="{vw:.0f}" height="{vh:.0f}" role="img" aria-label="autark8s">\n'
            f'  <g transform="translate({-vx:.3f} {-vy:.3f}) scale({s:.6f} {-s:.6f})">{body}</g>\n</svg>\n')


f = load()
doc, (vw, vh), _, _ = build_wordmark(f)
(OUT / "wordmark-dark.svg").write_text(doc(N, C))
(OUT / "wordmark-light.svg").write_text(doc(NL, CL))
(OUT / "wordmark-mono.svg").write_text(mono_doc(f))
(OUT / "app-tile.svg").write_text(tile_doc(f, 512, TILE, TILE_B, N, C))
(OUT / "app-tile-light.svg").write_text(tile_doc(f, 512, PAPER, PAPER_B, NL, CL))
(OUT / "favicon.svg").write_text(glyph_doc(f, "8", 64, TILE, C))
(OUT / "favicon-light.svg").write_text(glyph_doc(f, "8", 64, PAPER, CL))
print(f"wordmark {vw:.1f} x {vh:.1f}")
for p in sorted(OUT.glob("*.svg")):
    print(p.name, p.stat().st_size)
