"""Offline structural gate. Run from lab root after lab.cjs."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, urljoin
import json
import sys


class Document(HTMLParser):
    def __init__(self, page):
        super().__init__()
        self.ids, self.links, self.assets = set(), [], []
        self.lang = self.canonical = None
        self.feed(page.read_text())

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html":
            self.lang = a.get("lang")
        if "id" in a:
            self.ids.add(a["id"])
        if tag == "a" and "href" in a:
            self.links.append(a["href"])
        if tag == "link" and a.get("rel") == "canonical":
            self.canonical = a["href"]
        if tag in ("img", "script", "source", "audio", "video"):
            if "src" in a:
                self.assets.append(a["src"])
            self.assets.extend(s.split()[0] for s in a.get("srcset", "").split(",") if s.strip())
        if tag == "link" and a.get("rel") in ("stylesheet", "icon", "preload"):
            self.assets.append(a["href"])


pages, errors = {}, []
for node in ("house", "rod"):
    root = Path("net/releases") / node
    for page in root.rglob("*.html"):
        route = "/" + str(page.relative_to(root)).removesuffix("index.html").rstrip("/")
        assert route not in pages, route
        doc = pages[route] = Document(page)
        assert doc.lang == (route.split("/")[1] if route.split("/")[1] in ("ru", "uk") else "en"), route
        for src in doc.assets:
            if src.startswith("/") and not (root / urlsplit(src).path.lstrip("/")).is_file():
                errors.append((route, src))
assert len(pages) == 41
for route, doc in pages.items():
    for link in doc.links:
        u = urlsplit(urljoin("https://groznov.net" + route, link))
        if u.hostname != "groznov.net":
            continue
        path = u.path.rstrip("/") or "/"
        if path not in pages and any((Path("net/releases") / n / path.lstrip("/")).is_file()
                                     for n in ("house", "rod")):
            continue
        if path not in pages or (u.fragment and u.fragment not in pages[path].ids):
            errors.append((route, link))
print("HTML", len(pages), "links", sum(len(p.links) for p in pages.values()), "unresolved", len(errors))
for error in errors[:20]:
    print(error)
if len(sys.argv) > 1:
    root = Path(sys.argv[1])
    data = json.loads((root / "raw.json").read_text())
    assert len(data) == 152
    assert all(not (r["missing"] or r["errors"] or r["overflow"]) for r in data if r["phase"] == "after")
    for r in data:
        if r["phase"] == "after":
            assert r["js"] <= 1024 * (80 if r["node"] in ("house", "rod") else 150)
            assert r["bytes"] <= 450 * 1024
    scans = list(root.glob("*-axe.json"))
    assert len(scans) == 16 and all(not json.loads(f.read_text()) for f in scans)
    print("152 browser samples, 16 clean axe scans, gzip budget OK")
sys.exit(bool(errors))
