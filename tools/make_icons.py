#!/usr/bin/env python3
"""Icônes de Camp d'hiver : la croix au feutre rouge du mur des 63 jours, sur fond encre.

Usage : python3 tools/make_icons.py   (demande Pillow)
"""
from pathlib import Path

from PIL import Image, ImageDraw

INK = (17, 24, 35)
RED = (214, 58, 40)
OUT = Path(__file__).resolve().parent.parent / "public" / "icons"


def quad(p0, p1, p2, n=60):
    pts = []
    for i in range(n + 1):
        t = i / n
        x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t ** 2 * p2[0]
        y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t ** 2 * p2[1]
        pts.append((x, y))
    return pts


def stroke(draw, pts, width, color):
    r = width / 2
    for a, b in zip(pts, pts[1:]):
        draw.line([a, b], fill=color, width=round(width))
    for x, y in pts:
        draw.ellipse([x - r, y - r, x + r, y + r], fill=color)


def icon(size: int, box: float, oversample: int = 4) -> Image.Image:
    """`box` = part de l'icône occupée par la croix (plus petit pour l'icône « maskable »)."""
    s = size * oversample
    img = Image.new("RGB", (s, s), INK)
    d = ImageDraw.Draw(img)
    m = s * (1 - box) / 2
    span = s - 2 * m
    P = lambda fx, fy: (m + fx * span, m + fy * span)
    w = span * 0.16
    stroke(d, quad(P(0.06, 0.1), P(0.52, 0.44), P(0.94, 0.9)), w, RED)
    stroke(d, quad(P(0.92, 0.06), P(0.5, 0.54), P(0.1, 0.94)), w, RED)
    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    targets = {
        "icon-192.png": (192, 0.62),
        "icon-512.png": (512, 0.62),
        "icon-maskable-512.png": (512, 0.5),
        "apple-touch-icon.png": (180, 0.6),
    }
    for name, (size, box) in targets.items():
        icon(size, box).save(OUT / name, optimize=True)
        print(f"{name}  {size}×{size}")


if __name__ == "__main__":
    main()
