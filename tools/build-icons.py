#!/usr/bin/env python3
"""Draws the home-screen icons in icons/ (needs Pillow): python tools/build-icons.py"""
import math
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "icons"
SKY, RED, MARIGOLD, CREAM, TEAL = (20, 35, 74), (216, 52, 43), (255, 184, 28), (255, 244, 217), (23, 165, 156)


def star(cx, cy, outer, inner):
    return [
        (cx + r * math.cos(a), cy + r * math.sin(a))
        for i in range(10)
        for r, a in [(inner if i % 2 else outer, math.radians(-90 + i * 36))]
    ]


def build(size, full_bleed):
    """A casino chip with a parol star. full_bleed: square background, art in the safe zone."""
    s = size * 4
    img = Image.new("RGBA", (s, s), SKY + (255,) if full_bleed else (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if not full_bleed:
        d.rounded_rectangle((0, 0, s - 1, s - 1), radius=s * 0.21, fill=SKY)
    c, r = s / 2, s * (0.37 if full_bleed else 0.43)
    disc = lambda q, fill: d.ellipse((c - r * q, c - r * q, c + r * q, c + r * q), fill=fill)
    disc(1, CREAM)
    for i in range(8):
        d.pieslice((c - r, c - r, c + r, c + r), i * 45 - 11, i * 45 + 11, fill=RED)
    disc(0.78, CREAM)
    disc(0.72, TEAL)
    d.polygon(star(c, c + r * 0.03, r * 0.66, r * 0.27), fill=CREAM)
    d.polygon(star(c, c + r * 0.03, r * 0.57, r * 0.23), fill=RED)
    d.polygon(star(c, c + r * 0.03, r * 0.31, r * 0.125), fill=MARIGOLD)
    img = img.resize((size, size), Image.LANCZOS)
    return img.convert("RGB") if full_bleed else img


for name, size, bleed in [
    ("icon-192", 192, False), ("icon-512", 512, False),
    ("icon-maskable-192", 192, True), ("icon-maskable-512", 512, True),
    ("apple-touch-icon-180", 180, True),
]:
    build(size, bleed).save(OUT / f"{name}.png", optimize=True)
