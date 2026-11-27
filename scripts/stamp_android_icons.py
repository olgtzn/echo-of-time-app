"""
Stamps public/icon-512.png into all Capacitor Android launcher mipmap folders
AND configures Google AdMob APPLICATION_ID inside strings.xml & AndroidManifest.xml.
"""
from pathlib import Path
from PIL import Image

ADMOB_APP_ID = "ca-app-pub-4807990840043329~9876778919"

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

# 1. Inject admob_app_id into strings.xml
strings_path = res / "values" / "strings.xml"
if strings_path.exists():
    s_txt = strings_path.read_text(encoding="utf-8")
    if "admob_app_id" not in s_txt:
        s_txt = s_txt.replace(
            "</resources>",
            f'    <string name="admob_app_id">{ADMOB_APP_ID}</string>\n</resources>',
        )
        strings_path.write_text(s_txt, encoding="utf-8")

# 2. Inject com.google.android.gms.ads.APPLICATION_ID into AndroidManifest.xml
manifest_path = Path("android/app/src/main/AndroidManifest.xml")
if manifest_path.exists():
    m_txt = manifest_path.read_text(encoding="utf-8")
    if "com.google.android.gms.ads.APPLICATION_ID" not in m_txt:
        meta_tag = (
            '        <meta-data\n'
            '            android:name="com.google.android.gms.ads.APPLICATION_ID"\n'
            '            android:value="@string/admob_app_id" />\n'
            '    </application>'
        )
        m_txt = m_txt.replace("</application>", meta_tag)
        manifest_path.write_text(m_txt, encoding="utf-8")

print("Stamped custom Echo Of Time icons & configured AdMob APPLICATION_ID!")
