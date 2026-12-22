"""Rebuild the original brushed-metal textures. Requires Pillow.

The generated WebP files are committed, so Python is not needed to run or build
the website.
"""

from math import floor, sin
from pathlib import Path

from PIL import Image, ImageDraw

ASSETS = Path(__file__).resolve().parents[1] / "src" / "assets"
ASSETS.mkdir(parents=True, exist_ok=True)

seed = 73


def random_value():
    global seed
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646


# Match the random sequence used for the studio environment.
for _ in range(180 * 5):
    random_value()

grain = bytearray(512 * 512)
for y in range(512):
    for x in range(512):
        value = 110 + random_value() * 65 + sin(y * 0.42) * 10
        value += sin(x * 0.08 + y * 0.02) * 8
        grain[y * 512 + x] = max(0, min(255, int(value)))
Image.frombytes("L", (512, 512), bytes(grain)).save(
    ASSETS / "grain.webp", quality=85, method=6
)

field = [random_value() for _ in range(33 * 33)]


def noise(x, y):
    a, b = floor(x), floor(y)
    u, v = x - a, y - b

    def at(i, j):
        return field[(j % 33) * 33 + (i % 33)]

    top = at(a, b) * (1 - u) + at(a + 1, b) * u
    bottom = at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u
    return top * (1 - v) + bottom * v


pixels = bytearray(1024 * 1024 * 3)
for y in range(1024):
    for x in range(1024):
        cloud = noise(x / 32, y / 32)
        coarse = noise(x / 112, y / 112)
        band = max(0, sin(x * 0.009 + y * 0.014 + coarse * 0.9)) ** 5
        streak = sin(x * 0.32 + cloud * 2) * 5 + sin(y * 0.83) * 5
        value = 31 + cloud * 30 + coarse * 26 + band * 92 + streak
        value = max(12, min(205, value + (random_value() - 0.5) * 35))
        offset = (y * 1024 + x) * 3
        pixels[offset : offset + 3] = bytes(
            (int(value * 0.92), int(value * 0.98), int(value * 1.03))
        )

plate = Image.frombytes("RGB", (1024, 1024), bytes(pixels))
overlay = Image.new("RGBA", plate.size)
draw = ImageDraw.Draw(overlay)
for position in range(0, 1024, 32):
    draw.line((position, 0, position, 1024), fill=(185, 211, 220, 66))
    draw.line((0, position, 1024, position), fill=(185, 211, 220, 51))
for _ in range(1900):
    alpha = int(random_value() * 0.23 * 255)
    x, y = random_value() * 1024, random_value() * 1024
    width, height = random_value() * 38 + 1, random_value() * 2 + 0.3
    draw.rectangle((x, y, x + width, y + height), fill=(225, 239, 245, alpha))
Image.alpha_composite(plate.convert("RGBA"), overlay).convert("RGB").save(
    ASSETS / "plate.webp", quality=90, method=6
)
