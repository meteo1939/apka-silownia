"""Generate FitQuest PWA, favicon and Android launcher/splash assets.

Run from the repository root:
    py scripts/generate-icons.py

The dumbbell mark mirrors public/favicon.svg: near-black glyph on the
lime brand colour. Outputs are deterministic so the script can be
re-run after a palette change.
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
ANDROID_RES = ROOT / "fitquest-android" / "android" / "app" / "src" / "main" / "res"

BACKGROUND = (5, 7, 8, 255)
ACCENT = (212, 255, 63, 255)
INK = (11, 16, 4, 255)
SUPERSAMPLE = 4


def _font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for candidate in (
        Path(r"C:\Windows\Fonts\segoeuib.ttf"),
        Path(r"C:\Windows\Fonts\arialbd.ttf"),
    ):
        if candidate.exists():
            return ImageFont.truetype(str(candidate), size)
    return ImageFont.load_default()


def _rounded_mask(size: int, radius_ratio: float = 0.22) -> Image.Image:
    scale = SUPERSAMPLE
    mask = Image.new("L", (size * scale, size * scale), 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle(
        (0, 0, size * scale - 1, size * scale - 1),
        radius=int(size * scale * radius_ratio),
        fill=255,
    )
    return mask.resize((size, size), Image.Resampling.LANCZOS)


def _circle_mask(size: int) -> Image.Image:
    scale = SUPERSAMPLE
    mask = Image.new("L", (size * scale, size * scale), 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((0, 0, size * scale - 1, size * scale - 1), fill=255)
    return mask.resize((size, size), Image.Resampling.LANCZOS)


def _draw_dumbbell(draw: ImageDraw.ImageDraw, cx: float, cy: float, length: float) -> None:
    """Draw the FitQuest dumbbell glyph centred on (cx, cy)."""
    bar = length * 0.62
    bar_h = max(2, int(length * 0.11))
    plate_w = max(3, int(length * 0.15))
    plate_h = length * 0.52
    inner_w = max(2, int(length * 0.09))
    inner_h = length * 0.30
    gap = length * 0.09

    draw.rounded_rectangle(
        (cx - bar / 2, cy - bar_h / 2, cx + bar / 2, cy + bar_h / 2),
        radius=bar_h / 2,
        fill=INK,
    )
    for direction in (-1, 1):
        outer_center = cx + direction * (bar / 2 + plate_w / 2)
        draw.rounded_rectangle(
            (
                outer_center - plate_w / 2,
                cy - plate_h / 2,
                outer_center + plate_w / 2,
                cy + plate_h / 2,
            ),
            radius=plate_w / 2,
            fill=INK,
        )
        inner_center = cx + direction * (bar / 2 - gap - inner_w / 2)
        draw.rounded_rectangle(
            (
                inner_center - inner_w / 2,
                cy - inner_h / 2,
                inner_center + inner_w / 2,
                cy + inner_h / 2,
            ),
            radius=inner_w / 2,
            fill=INK,
        )


def brand_icon(size: int, *, mask: str = "rounded", glyph_ratio: float = 0.58) -> Image.Image:
    scale = SUPERSAMPLE
    canvas = Image.new("RGBA", (size * scale, size * scale), (0, 0, 0, 0))
    draw = ImageDraw.Draw(canvas)
    draw.rectangle((0, 0, size * scale, size * scale), fill=ACCENT)
    _draw_dumbbell(draw, size * scale / 2, size * scale / 2, size * scale * glyph_ratio)
    canvas = canvas.resize((size, size), Image.Resampling.LANCZOS)
    if mask == "circle":
        canvas.putalpha(_circle_mask(size))
    elif mask == "rounded":
        canvas.putalpha(_rounded_mask(size))
    return canvas


def adaptive_foreground(size: int) -> Image.Image:
    scale = SUPERSAMPLE
    canvas = Image.new("RGBA", (size * scale, size * scale), (0, 0, 0, 0))
    draw = ImageDraw.Draw(canvas)
    # Adaptive icons keep the mark inside the central 66/108 safe zone.
    _draw_dumbbell(draw, size * scale / 2, size * scale / 2, size * scale * 0.42)
    return canvas.resize((size, size), Image.Resampling.LANCZOS)


def splash(width: int, height: int) -> Image.Image:
    canvas = Image.new("RGBA", (width, height), BACKGROUND)
    draw = ImageDraw.Draw(canvas)
    short = min(width, height)
    mark = int(short * 0.20)
    cx, cy = width / 2, height / 2 - short * 0.02

    icon = brand_icon(mark, glyph_ratio=0.58)
    canvas.alpha_composite(icon, (int(cx - mark / 2), int(cy - mark / 2)))

    label = "FitQuest"
    font = _font(max(20, int(short * 0.075)))
    box = draw.textbbox((0, 0), label, font=font)
    draw.text(
        (cx - (box[2] - box[0]) / 2, cy + mark * 0.68),
        label,
        font=font,
        fill=(245, 245, 245, 255),
    )
    return canvas


def main() -> None:
    PUBLIC.mkdir(parents=True, exist_ok=True)
    for size in (192, 512):
        brand_icon(size).save(PUBLIC / f"pwa-{size}x{size}.png")
    brand_icon(512, glyph_ratio=0.44).save(PUBLIC / "maskable-512x512.png")
    brand_icon(180, mask="rounded").save(PUBLIC / "apple-touch-icon.png")
    brand_icon(32, mask="rounded").save(PUBLIC / "favicon-32x32.png")

    launcher_sizes = {
        "mipmap-mdpi": 48,
        "mipmap-hdpi": 72,
        "mipmap-xhdpi": 96,
        "mipmap-xxhdpi": 144,
        "mipmap-xxxhdpi": 192,
    }
    for folder, size in launcher_sizes.items():
        target = ANDROID_RES / folder
        target.mkdir(parents=True, exist_ok=True)
        brand_icon(size).save(target / "ic_launcher.png")
        brand_icon(size, mask="circle").save(target / "ic_launcher_round.png")
        adaptive_foreground(int(size * 2.25)).save(target / "ic_launcher_foreground.png")

    splash_sizes = {
        "drawable": (480, 320),
        "drawable-land-mdpi": (480, 320),
        "drawable-land-hdpi": (800, 480),
        "drawable-land-xhdpi": (1280, 720),
        "drawable-land-xxhdpi": (1600, 960),
        "drawable-land-xxxhdpi": (1920, 1280),
        "drawable-port-mdpi": (320, 480),
        "drawable-port-hdpi": (480, 800),
        "drawable-port-xhdpi": (720, 1280),
        "drawable-port-xxhdpi": (960, 1600),
        "drawable-port-xxxhdpi": (1280, 1920),
    }
    for folder, (width, height) in splash_sizes.items():
        target = ANDROID_RES / folder
        target.mkdir(parents=True, exist_ok=True)
        splash(width, height).save(target / "splash.png")

    print("Generated PWA icons, Android launcher icons and splash screens.")


if __name__ == "__main__":
    main()
