"""Acceptance of the local series only. Run from the common lab root."""
import json
import sys
from pathlib import Path

root = Path(sys.argv[1] if len(sys.argv) > 1 else "stage2")
if not __debug__:
    raise RuntimeError("checks require assertions")


def read(name):
    return (root / name).read_text()


def load(name):
    return json.loads(read(name))


def percentile(values, rank):
    return sorted(values)[(len(values) * rank + 99) // 100 - 1]


nodes = ["house", "rod", "adam", "estate"]
mobile = load("mobile.json")
assert len(mobile) == 36
for node in nodes:
    rows = [r for r in mobile if r["node"] == node]
    assert sorted(r["i"] for r in rows) == list(range(9))
    assert all(r["lang"] == "ru" and not r["overflow"] and 0 < r["bytes"] <= 450 * 1024 for r in rows)
    assert 0 < percentile([r["lcp"] for r in rows], 75) <= 2000
    assert percentile([r["cls"] for r in rows], 75) <= 0.05

zoom = load("zoom.json")
assert len(zoom) == 12
for node, langs in zip(nodes, ["en ru uk", "en ru uk", "ru en uk de pl", "ru"]):
    assert sorted(r["lang"] for r in zoom if r["node"] == node) == sorted(langs.split())
for r in zoom:
    assert r["lang"] == r["expected"] and r["focus"] and r["headings"] and not r["issues"]
    assert r["outer"] == 1440 and r["inner"] == 720 and r["dpr"] == 2 and not r["overflow"]

for i in range(1, 4):
    run = load(f"bench{i}.json")
    assert [len(g) for g in run["ms"]] == [20]*5
    assert 0 < percentile(sum(run["ms"], []), 95) == run["p95"] <= 800

results = [line.split(" ", 2) for line in read("accepted.log").splitlines() if line.startswith("RESULT ")]
assert [r[1] for r in results] == nodes + ["recovery"]
for i, (_, _, row) in enumerate(results):
    expected = ["OK"]*4
    if i < 4:
        expected[i] = ["503", "503", "demo + visible error", "example + 503"][i]
    assert json.loads(row) == expected

assert "5 manual submits, 5 POSTs" in read("chat.log")
assert "28 passed" in read("image-test.log")
assert "no application, no private routes, no network: OK" in read("standalone.log")
assert "tables=41 messages=100 attachment=1" in read("pg.log")
assert "blobs/letter.txt: OK" in read("pg.log")
rod = read("vm1000.log")
assert '"files": 1000' in rod and rod.strip().endswith("OK")
print("A: 36 mobile loads, 12 zoom checks, 300 saves, 4x4 + recovery, chat, PG fixture and offline ROD OK")
