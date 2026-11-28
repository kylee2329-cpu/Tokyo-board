#!/usr/bin/env python3
"""make_icons.py — 도쿄 보드 PWA 아이콘 생성

남색 밤하늘 그라데이션 위에 흰 종이비행기 + 붉은 해.
실행: python3 tools/make_icons.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "assets"
S = 1024


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient(size, c1=(13, 20, 38), c2=(29, 78, 216)):
    img = Image.new("RGB", (size, size), c1)
    d = ImageDraw.Draw(img)
    for y in range(size):
        t = y / max(1, size - 1)
        d.line([(0, y), (size, y)], fill=lerp(c1, c2, t ** 0.9))
    return img


def rounded_mask(size, radius):
    m = Image.new("L", (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
    return m


def draw_icon(pad_ratio=0.0, radius_ratio=0.235, square=False):
    base = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    inner = int(S * (1 - 2 * pad_ratio))
    off = (S - inner) // 2

    bg = gradient(inner).convert("RGBA")
    if not square:
        bg.putalpha(rounded_mask(inner, int(inner * radius_ratio)))
    base.alpha_composite(bg, (off, off))

    d = ImageDraw.Draw(base)
    u = inner / 100.0

    def X(v):
        return off + v * u

    # 붉은 해 (오른쪽 위)
    r = 13 * u
    cx, cy = X(74), X(26)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(248, 113, 113, 255))

    # 종이비행기 (왼쪽 아래 → 오른쪽 위)
    plane = [
        (X(8), X(62)),
        (X(86), X(24)),
        (X(60), X(84)),
        (X(50), X(58)),
    ]
    d.polygon(plane, fill=(255, 255, 255, 252))
    # 접힌 날개 음영
    wing = [
        (X(50), X(58)),
        (X(86), X(24)),
        (X(58), X(66)),
    ]
    d.polygon(wing, fill=(203, 213, 225, 255))
    return base


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    icon = draw_icon()
    icon.resize((512, 512), Image.LANCZOS).save(OUT / "icon-512.png")
    icon.resize((192, 192), Image.LANCZOS).save(OUT / "icon-192.png")
    icon.resize((180, 180), Image.LANCZOS).save(OUT / "icon-180.png")
    icon.resize((32, 32), Image.LANCZOS).save(OUT / "favicon.png")

    maskable = draw_icon(pad_ratio=0.10, square=True)
    maskable.resize((512, 512), Image.LANCZOS).save(OUT / "icon-maskable-512.png")
    print("icons written to", OUT)


if __name__ == "__main__":
    main()
