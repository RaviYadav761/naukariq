#!/usr/bin/env python3
"""Draw the 1200x630 social card and the brand avatars in the v4 palette.

The card is generated, not hand-exported, so the palette can never drift from
app/globals.css: paper #F7F6F0, ink #121417, accent #FF4F2E, muted #4B4F55.
It carries no counts on purpose - numbers on a shared link go stale.

    python3 scripts/make-og.py [--fonts DIR]

Needs Pillow and the four TTFs (Instrument Serif, Inter 400/600, IBM Plex Mono).
"""
import argparse, os
from PIL import Image, ImageDraw, ImageFont

PAPER, INK, ACCENT, MUTED, DIM, RULE = "#F7F6F0", "#121417", "#FF4F2E", "#4B4F55", "#6B6F75", "#DEDCD2"
W, H = 1200, 630
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def f(fonts, name, size):
    return ImageFont.truetype(os.path.join(fonts, name), size)

def wrap(draw, text, font, max_w):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=font) <= max_w:
            cur = t
        else:
            lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines

def card(fonts, out):
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    serif, sans, sans6, mono = f(fonts, "InstrumentSerif.ttf", 96), f(fonts, "Inter400.ttf", 24), f(fonts, "Inter600.ttf", 27), f(fonts, "PlexMono.ttf", 17)

    # mark: ink tile, accent N
    x, y, s = 64, 56, 44
    d.rounded_rectangle([x, y, x + s, y + s], radius=10, fill=INK)
    d.text((x + s / 2, y + s / 2 - 1), "N", font=f(fonts, "Inter600.ttf", 26), fill=ACCENT, anchor="mm")
    d.text((x + s + 14, y + 6), "naukriq.me", font=sans6, fill=INK)

    # headline
    h1, h2 = "New launches,", "ranked by traction."
    d.text((64, 190), h1, font=serif, fill=INK)
    d.text((64, 288), h2, font=serif, fill=INK)
    # 3px accent rule under the word "traction."
    tw = d.textlength("ranked by ", font=serif)
    dw = d.textlength("traction.", font=serif)
    d.rectangle([64 + tw, 288 + 100, 64 + tw + dw - 8, 288 + 104], fill=ACCENT)

    # one plain line
    body = ("Every new website, AI tool and developer launch, ranked by the score "
            "the platform that announced it published, not by traffic.")
    yy = 430
    for ln in wrap(d, body, sans, 860):
        d.text((64, yy), ln, font=sans, fill=MUTED); yy += 34

    d.rectangle([64, 548, W - 64, 549], fill=RULE)
    d.text((64, 566), "naukriq.me  ·  free, no signup  ·  no traffic estimates", font=mono, fill=DIM)

    img.save(out, optimize=True)
    print("wrote", out, img.size)

def avatar(fonts, size, out):
    img = Image.new("RGB", (size, size), PAPER)
    d = ImageDraw.Draw(img)
    pad = int(size * 0.12)
    d.rounded_rectangle([pad, pad, size - pad, size - pad], radius=int(size * 0.16), fill=INK)
    d.text((size / 2, size / 2 - size * 0.01), "N", font=f(fonts, "Inter600.ttf", int(size * 0.5)), fill=ACCENT, anchor="mm")
    img.save(out, optimize=True)
    print("wrote", out, img.size)

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--fonts", default="/tmp/fonts")
    a = ap.parse_args()
    card(a.fonts, os.path.join(ROOT, "public/og-image.png"))
    avatar(a.fonts, 1024, os.path.join(ROOT, "public/brand/avatar-1024.png"))
    avatar(a.fonts, 512, os.path.join(ROOT, "public/brand/social-avatar-512.png"))
