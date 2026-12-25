"""Run after npm run build. Check all three homepages and the press downloads."""
from pathlib import Path
from urllib.parse import unquote
import json
import re


def verify(root, lang):
    prefix = "" if lang == "en" else lang + "/"
    home = (root / (lang + ".html" if prefix else "index.html")).read_text()
    order = ("news", "manifest", "rod", "adam", "estate", "capsule", "trust",
             "projects", "chronicle", "svod", "tur", "heritage", "contact")
    sections = re.findall(r'<section\b[^>]*\bid="([^"]+)"', home)
    assert [key for key in sections if key in order] == list(order), sections
    motto = {"ru": "на века.", "uk": "на віки.", "en": "for centuries."}[lang]
    for css_class in ("hero-lead", "big"):
        paragraph, = re.findall(rf'<p\b[^>]*\bclass="{css_class}"[^>]*>(.*?)</p>', home, re.S)
        assert paragraph.strip().endswith(motto), (lang, css_class, paragraph)
    assert f'/api/house/chronicle/{lang}"' in home
    assert home.count('name="estate-date"') == 3
    assert home.count('name="adam-letter"') == 2
    assert 'id="archive-query"' in home
    assert f'href="/{prefix}about#press"' in home
    visit = json.loads(Path(f"src/i18n/{lang}.json").read_text())["home"]["visit"]
    for page in [home, (root / (prefix + "rod.html")).read_text()]:
        data, = re.findall(r'href="data:text/html;charset=utf-8,([^"]+)"', page)
        sample = unquote(data)
        assert visit["letter"] in sample and "<script" not in sample
    about = (root / (prefix + "about.html")).read_text()
    for project in ("adam", "estate", "rod"):
        asset = f"press/{project}-{lang}.webp"
        assert f'href="/{asset}"' in about and (root / asset).read_bytes()[8:12] == b"WEBP"
    assert 'href="/crest-main.png"' in about and (root / "crest-main.png").is_file()


if __name__ == "__main__":
    for language in ("en", "ru", "uk"):
        verify(Path("dist"), language)
        print(language, "house, capsule, press OK")
