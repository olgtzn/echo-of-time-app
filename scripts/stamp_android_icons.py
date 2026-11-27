"""Stamps public/icon-512.png into all Capacitor Android launcher mipmap folders."""
from pathlib import Path
from PIL import Image

icon = Image.open("public/icon-512.png").convert("RGBA")
res = Path("android/app/src/main/res")
sizes = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}

for folder, px in sizes.items():
    d = res / folder
    d.mkdir(parents=True, exist_ok=True)
    resized = icon.resize((px, px), Image.Resampling.LANCZOS)
    resized.save(d / "ic_launcher.png", "PNG")
    resized.save(d / "ic_launcher_round.png", "PNG")
    fg = Image.new("RGBA", (int(px * 2.25), int(px * 2.25)), (6, 10, 20, 255))
    inner = icon.resize((int(px * 1.45), int(px * 1.45)), Image.Resampling.LANCZOS)
    off = (fg.width - inner.width) // 2
    fg.paste(inner, (off, off), inner)
    fg.save(d / "ic_launcher_foreground.png", "PNG")

print("Stamped custom Echo Of Time icons across all Android densities!")
