#!/usr/bin/env python3
"""Языки мира groznov.net: собрать исходник и перевести недостающее (25.12.2026).

Исходник — английский (рядом русский для смысла), переводчик — _control/perevod/perevod.py Стека.
Запуск из корня сайта: python3 scripts/perevesti.py [--check]. Правишь en.json — запусти снова: обновится только изменённое.
Правовые страницы (refund, rod/terms, rod/privacy) не переводятся: утверждены на EN, RU, UK.
"""
import json, os, re, subprocess, sys, tempfile
from pathlib import Path

K = Path(__file__).resolve().parent.parent
PEREVODCHIK = os.environ.get("PEREVODCHIK", "/data/stack/_control/perevod/perevod.py")
MIR = re.findall(r'"(\w+)"', re.search(r"MIR = \[(.*?)\]", (K / "src/i18n/locales.ts").read_text())[1])
chitat = lambda p: json.loads((K / p).read_text())
tmp = Path(tempfile.mkdtemp())
bedy = 0


def perevod(imya, en, ru, kuda, kontekst, yazyki=MIR, dop=()):
    global bedy
    (tmp / f"{imya}.en.json").write_text(json.dumps(en, ensure_ascii=False)); (tmp / f"{imya}.ru.json").write_text(json.dumps(ru, ensure_ascii=False))
    bedy += bool(subprocess.run([sys.executable, PEREVODCHIK, "--src", tmp / f"{imya}.en.json", "--ref", tmp / f"{imya}.ru.json", "--out-dir", K / kuda,
                                 "--lang", *yazyki, "--kontekst", kontekst, *dop, *[a for a in sys.argv[1:] if a == "--check"]]).returncode)


en, ru = chitat("src/i18n/en.json"), chitat("src/i18n/ru.json")
en["letter"]["origin_note"] = "The letter was written in Russian on 23 August 2026. This version is a translation by the House, made with the help of AI; the original is canon."
en["svod"]["home_note"] = "Translation. The certified original of the Code is in Russian."
perevod("dom", en, ru, "src/i18n/mir/dom", "main site of the House: family, heritage, projects, Adam's letter to the world (solemn, first person), the Court for AI agents; citata = notes for journalists (precise, legally careful); guide = practical archive advice. meta.title must keep the separator ' — ' (space, em dash, space) exactly once, House name first; quoted words like 'ribbon' must match the word used in the letter about the apple tree; the year format stays; home.news = legal-sensitive announcement: the name “Круг” stays in Cyrillic exactly, never translate it as a name; the application is NOT filed yet, never write 'patent pending' or 'patented'")
for imya, f, k in (("rod", "rod", "ROD, a private home system for family archives; honest product copy"), ("ceny", "rod-pricing", "ROD plans and prices; keep every number, unit and price exactly")):
    d = chitat(f"src/i18n/{f}.json"); perevod(imya, d["en"], d["ru"], f"src/i18n/mir/{imya}", k)

d = chitat("src/i18n/svyaz.json")
perevod("svyaz", d["en"], d["ru"], "src/i18n/mir/svyaz", "House Messenger, an encrypted family messenger that is announced but NOT open yet: announcement page and a clickable demo. Plain, warm, exact. Never promise more than the source says (calls come later, no independent security review, not on sale). `b` = button labels, short. `signs` = names of emoji. Vera (sister), Dad, Alex, Uncle Pavel are characters: transliterate. Matrix, Synapse, Element, Estate, Linux, Pro stay in Latin script. The messenger's own name must be exactly the one used on this site: " + str(dict(re.findall(r'(\w+): "(.*?)"', (K / "src/lib/house-resources.ts").read_text().split("svyazLabel")[1].split("};")[0]))))

d = chitat("src/i18n/studiya.json")
perevod("studiya", d["en"], d["ru"], "src/i18n/mir/studiya", "MOZG DOMA Studio, an online studio on the House's own machine: page on the House site. Plain, warm, exact, never promise more than the source says. MOZG DOMA stays in Latin script; the studio itself speaks only Ukrainian, Russian and English; film = short video; `cta`, `more` = short button labels")

# Подписи рядом с кодом: pick({ ru, uk, en }) в компонентах; ключ перевода — английская строка
podpisi, smysl = {}, {}
stroka = r'"((?:[^"\\\\]|\\\\.)*)"'
for f in sorted((K / "src/components").glob("*.astro")):
    s = f.read_text().replace("'", '"') if "pick({ ru: '" in f.read_text() else f.read_text()
    for m in re.finditer(r"pick\(\{(.*?)\}, (?:locale|localeFrom)", s, re.S):
        po = {}
        for l in ("ru", "en"):
            x = re.search(rf'\b{l}\s*:\s*(\[.*?\]|"(?:[^"\\]|\\.)*")', m[1], re.S)
            if x:
                v = json.loads(re.sub(r",\s*\]", "]", x[1])); po[l] = v if isinstance(v, list) else [v]
        for a, b in zip(po.get("en", []), po.get("ru", po.get("en", []))):
            podpisi[a] = a; smysl[a] = b
zametka = re.search(r'const zametka = "(.*?)";', (K / "src/components/Footer.astro").read_text())[1]
podpisi[zametka] = zametka
prod = chitat("src/legal/prodavec.json")["footer"]; podpisi[prod["en"]] = prod["en"]; smysl[prod["en"]] = prod["ru"]
perevod("prochee", podpisi, smysl, "src/i18n/mir/prochee", "short interface labels, footer notes; the seller's name 'Kolmykova Yuliia Valeriivna', 'Paddle.com Market Limited' and 'Merchant of Record' stay in Latin script")

# Свод законов: полный текст по абзацам, исходник — русский заверенный
def kuski(p): return {f"{i:03}": x for i, x in enumerate(re.split(r"\n\s*\n", (K / p).read_text().strip()))}
svod = kuski("src/data/svod/svod.md")
perevod("svod", svod, {}, "src/i18n/mir/svod", "The Code of Laws of the House of Groznov: a philosophical code, source language here is RUSSIAN. Solemn, precise, plain. Кривда/Krivda, Maat, The Kybalion stay as terms (transliterate, gloss as in source). Father/Mother of the House, Kin (Род). Keep markdown markers, tables, numbering. GLOSSARY, obligatory, take the column of the target language, inflect as grammar needs, never use a word that means God for the Creator of the House: " + (K / "scripts/svod_terminy.json").read_text(), MIR + ["en", "uk"], ("--razmer", "9000"))
perevod("kratko", kuski("src/data/svod/svod_kratko_en.md"), {}, "src/i18n/mir/kratko", "short form of the Code of Laws of the House: solemn, precise, plain; keep markdown and list markers. GLOSSARY: " + (K / "scripts/svod_terminy.json").read_text(), MIR)

# Свод правил двустороннего обмена между домами: шапка и текст по абзацам
sh = chitat("src/data/obmen/shapka.json")
perevod("obmen", {"shapka": sh["en"], "tekst": kuski("src/data/obmen/en.md")}, {"shapka": sh["ru"], "tekst": kuski("src/data/obmen/ru.md")}, "src/i18n/mir/obmen",
        "public rules by which houses that run their own AI exchange checked lessons. Plain, warm, exact, short sentences; these are rules, so never soften or strengthen a promise. 'house' = a family, workshop or team with its own AI and a responsible person: use the ordinary word for a home/household, the same one everywhere. 'assistants' = AI assistants. Keep markdown markers, list numbers and the number 369")

# Сад на сто лет
slova = {k: json.loads("[" + v + "]") for k, v in re.findall(r"^(\w+):\[(.*)\],?$", re.sub(r"'((?:[^'\\]|\\.)*)'", lambda m: json.dumps(m[1].replace("\\'", "'"), ensure_ascii=False), (K / "public/garden/words.js").read_text()), re.M)}
perevod("sad", {k: v[2] for k, v in slova.items()}, {k: v[0] for k, v in slova.items()}, "src/i18n/mir/sad", "browser game about an apple tree and four generations of a family; '|' separates variants: keep exactly the same number of '|' and the same order")

if "--check" not in sys.argv:
    for l in MIR:
        d = chitat(f"src/i18n/mir/kratko/{l}.json"); (K / f"src/data/svod/svod_kratko_{l}.md").write_text("\n\n".join(d[k] for k in sorted(d)) + "\n")
        d = chitat(f"src/i18n/mir/sad/{l}.json")
        for k, v in slova.items():
            if d[k].count("|") != v[2].count("|"): bedy += 1; print("САД: число вариантов", l, k)
        (K / "public/garden/mir").mkdir(exist_ok=True); (K / f"public/garden/mir/{l}.js").write_text("export default " + json.dumps(d, ensure_ascii=False, indent=1) + "\n")
    for l in MIR:
        d = chitat(f"src/i18n/mir/obmen/{l}.json")["tekst"]; (K / f"src/data/obmen/{l}.md").write_text("\n\n".join(d[k] for k in sorted(d)) + "\n")
    for l in MIR + ["en", "uk"]:
        d = chitat(f"src/i18n/mir/svod/{l}.json"); (K / f"src/data/svod/svod_{l}.md").write_text("\n\n".join(d[k] for k in sorted(d)) + "\n")
    for l in MIR:
        t = chitat(f"src/i18n/mir/dom/{l}.json")["meta"]["title"]
        if t.count(" — ") != 1: bedy += 1; print("НАЗВАНИЕ: нет « — »", l, t)
sys.exit(bool(bedy))
