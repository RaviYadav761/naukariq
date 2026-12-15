#!/usr/bin/env python3
"""NaukriQ brand assets: mark, wordmark, lockups, favicons, app icons, OG image.

Two brand colours only:
  ink   #16180F  (the site's near-black text colour)
  lime  #C7EE6E  (the site's dark-mode accent)
plus the site's cream page colour #F5F3ED as the paper for the light lockup.

Run from the project root:  python3 scripts/brand/gen-brand.py
Writes SVG sources and PNG exports into public/ and public/brand/.
"""
from __future__ import annotations

import os
import subprocess
import sys

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.misc.transform import Transform

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PUB = os.path.join(ROOT, "public")
BRAND = os.path.join(PUB, "brand")
FONT = "/tmp/inter700.ttf"

INK = "#16180F"
LIME = "#C7EE6E"
CREAM = "#F5F3ED"
MUTED = "#5B5B50"

os.makedirs(BRAND, exist_ok=True)


# ---------------------------------------------------------------- the mark
# 512x512 tile, one square corner (top-right) so it is not just another rounded
# square at small sizes, with a geometric N built from two stems and a diagonal.
def mark_svg(size: int = 512, tile: str = INK, glyph: str = LIME, pad: float = 0.0) -> str:
    s = 512
    inset = 0
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s} {s}" width="{size}" height="{size}" role="img" aria-label="NaukriQ">
  <path d="M112 0 H400 A112 112 0 0 1 512 112 V400 A112 112 0 0 1 400 512 H112 A112 112 0 0 1 0 400 V112 A112 112 0 0 1 112 0 Z" fill="{tile}"/>
  <path d="M126 150 H184 L386 362 H328 Z" fill="{glyph}"/>
  <rect x="126" y="150" width="58" height="213" fill="{glyph}"/>
  <rect x="328" y="150" width="58" height="213" fill="{glyph}"/>
</svg>
"""


def mark_transparent_svg() -> str:
    """Mark without the tile: for use on an existing dark or light surface."""
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="NaukriQ">
  <path d="M126 150 H184 L386 362 H328 Z" fill="{INK}"/>
  <rect x="126" y="150" width="58" height="213" fill="{INK}"/>
  <rect x="328" y="150" width="58" height="213" fill="{INK}"/>
</svg>
"""


# ------------------------------------------------------------- the wordmark
def wordmark_paths(text: str = "naukriq", size: float = 100.0, font_path: str = FONT) -> tuple[str, float]:
    """Return (svg path data, advance width) for the text, as outlines."""
    font = TTFont(font_path)
    upem = font["head"].unitsPerEm
    cmap = font.getBestCmap()
    glyphs = font.getGlyphSet()
    scale = size / upem
    x = 0.0
    parts: list[str] = []
    for ch in text:
        name = cmap.get(ord(ch))
        if name is None:
            continue
        pen = SVGPathPen(glyphs)
        # flip y (font y-up, svg y-down) and scale to the requested size
        tpen = TransformPen(pen, Transform(scale, 0, 0, -scale, x, 0))
        glyphs[name].draw(tpen)
        d = pen.getCommands()
        if d:
            parts.append(d)
        x += glyphs[name].width * scale
    return " ".join(parts), x


def lockup_svg(dark: bool = False, height: int = 160) -> str:
    """Mark plus wordmark, side by side. dark=True for dark backgrounds."""
    tile = LIME if dark else INK
    glyph = INK if dark else LIME
    text = CREAM if dark else INK
    d, width = wordmark_paths("naukriq", 100.0)
    # mark occupies a square as tall as the cap height box
    mark_h = 128.0
    gap = 34.0
    total_w = mark_h + gap + width
    baseline = mark_h * 0.78
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {total_w:.0f} {mark_h:.0f}" width="{(total_w * height / mark_h):.0f}" height="{height}" role="img" aria-label="NaukriQ">
  <g transform="scale({mark_h / 512:.6f})">
    <path d="M112 0 H400 A112 112 0 0 1 512 112 V400 A112 112 0 0 1 400 512 H112 A112 112 0 0 1 0 400 V112 A112 112 0 0 1 112 0 Z" fill="{tile}"/>
    <path d="M126 150 H184 L386 362 H328 Z" fill="{glyph}"/>
  <rect x="126" y="150" width="58" height="213" fill="{glyph}"/>
  <rect x="328" y="150" width="58" height="213" fill="{glyph}"/>
  </g>
  <g transform="translate({mark_h + gap:.2f} {baseline:.2f})">
    <path d="{d}" fill="{text}"/>
  </g>
</svg>
"""



# ------------------------------------------------------------ social images
def og_image_svg() -> str:
    """1200x630 share card: cream paper, ink mark, wordmark, one honest line."""
    W, H = 1200, 630
    mark = 232.0
    mx, my = 88.0, 92.0
    word, word_w = wordmark_paths("naukriq", 150.0, "/tmp/inter700.ttf")
    tag, tag_w = wordmark_paths("New launches, ranked by traction.", 40.0, "/tmp/inter400.ttf")
    url, url_w = wordmark_paths("naukriq.me", 30.0, "/tmp/inter600.ttf")
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">
  <rect width="{W}" height="{H}" fill="{CREAM}"/>
  <g transform="translate({mx} {my}) scale({mark / 512:.6f})">
    <path d="M112 0 H400 A112 112 0 0 1 512 112 V400 A112 112 0 0 1 400 512 H112 A112 112 0 0 1 0 400 V112 A112 112 0 0 1 112 0 Z" fill="{INK}"/>
    <path d="M126 150 H184 L386 362 H328 Z" fill="{LIME}"/>
    <rect x="126" y="150" width="58" height="213" fill="{LIME}"/>
    <rect x="328" y="150" width="58" height="213" fill="{LIME}"/>
  </g>
  <g transform="translate({mx + mark + 56:.0f} {my + 168:.0f})"><path d="{word}" fill="{INK}"/></g>
  <g transform="translate({mx + mark + 56:.0f} {my + 238:.0f})"><path d="{tag}" fill="{MUTED}"/></g>
  <g transform="translate({mx} {H - 96:.0f})"><path d="{url}" fill="{MUTED}"/></g>
  <rect x="0" y="{H - 10}" width="{W}" height="10" fill="{LIME}"/>
</svg>
"""

def write(path: str, content: str) -> None:
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(content)
    print("wrote", os.path.relpath(path, ROOT))


def rasterize(svg_path: str, png_path: str, width: int, height: int | None = None) -> None:
    height = height or width
    cmd = [
        "magick", "-background", "none", svg_path,
        "-resize", f"{width}x{height}",
        png_path,
    ]
    subprocess.run(cmd, check=True)


def main() -> None:
    # SVG sources
    write(os.path.join(BRAND, "naukriq-mark.svg"), mark_svg())
    write(os.path.join(BRAND, "naukriq-mark-dark.svg"), mark_svg(tile=LIME, glyph=INK))
    write(os.path.join(BRAND, "naukriq-mark-mono.svg"), mark_transparent_svg())
    write(os.path.join(BRAND, "naukriq-logo.svg"), lockup_svg(dark=False))
    write(os.path.join(BRAND, "naukriq-logo-dark.svg"), lockup_svg(dark=True))
    write(os.path.join(PUB, "favicon.svg"), mark_svg(size=32))

    # PNG exports of the mark
    mark = os.path.join(BRAND, "naukriq-mark.svg")
    for px in (16, 32, 48, 180, 192, 512, 1024):
        out = os.path.join(BRAND, f"naukriq-mark-{px}.png")
        rasterize(mark, out, px)

    # site icons
    rasterize(mark, os.path.join(PUB, "apple-touch-icon.png"), 180)
    rasterize(mark, os.path.join(PUB, "icon-192.png"), 192)
    rasterize(mark, os.path.join(PUB, "icon-512.png"), 512)
    rasterize(mark, os.path.join(BRAND, "avatar-1024.png"), 1024)

    # share card
    og_svg = os.path.join(BRAND, "og-image.svg")
    write(og_svg, og_image_svg())
    rasterize(og_svg, os.path.join(PUB, "og-image.png"), 1200, 630)
    rasterize(og_svg, os.path.join(BRAND, "og-image-1200x630.png"), 1200, 630)

    # favicon.ico with the sizes browsers actually ask for
    from PIL import Image

    ico_sizes = [(16, 16), (32, 32), (48, 48)]
    base = Image.open(os.path.join(BRAND, "naukriq-mark-512.png")).convert("RGBA")
    base.save(os.path.join(PUB, "favicon.ico"), sizes=ico_sizes)
    print("wrote public/favicon.ico")

    print("done")


if __name__ == "__main__":
    sys.exit(main())
