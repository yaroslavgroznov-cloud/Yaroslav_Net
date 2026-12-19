"""Offline integration scenario. Run from the osnova repository with python -B - < rod1000.py."""
import hashlib
import json
import time
import unittest
from pathlib import Path

from osnova import kabinet_api, snimki
from osnova.ishod import Ishod
from osnova.puti import Puti
from osnova.yadro import Yadro
from testy.test_snimki import SKlyuchom


class Archive(SKlyuchom):
    def test_path(self):
        folder = self.koren / "letters"
        folder.mkdir()
        expected = {}
        for i in range(1000):
            name = f"Письмо-{i:04}.txt"
            content = f"Вымышленный архив. Документ {i:04}. Светлана родилась в 1931 году.".encode()
            (folder / name).write_bytes(content)
            expected[name] = hashlib.sha256(content).hexdigest()
        start = time.monotonic()
        self.ya.priyom.prinyat_papku("ded", folder)
        stats = {"import_s": time.monotonic()-start}
        self.assertEqual(len(self.ya.priyom.zapisi()), 1000)
        def lookup(ya, target):
            t = time.monotonic()
            hits = kabinet_api.arhiv(ya, "ded", "admin", {"q": target})
            elapsed = (time.monotonic()-t)*1000
            self.assertEqual(hits["vsego"], 1)
            self.assertEqual(hits["fayly"][0]["imya"], target)
            return hits["fayly"][0]["id"], elapsed
        target = "Письмо-0731.txt"
        source, stats["first_ms"] = lookup(self.ya, target)
        stats["warm_ms"] = [lookup(self.ya, f"Письмо-{i:04}.txt")[1] for i in range(0,1000,50)]
        pm = self.ya.pamyat
        person = pm.uzel_sozdat("chelovek", "Светлана", kto="ded").id
        self.assertEqual(pm.vnesti("ded", person, "data_rozhdeniya", znachenie="1931",
                                   istochnik=source, krug="rod").ishod, Ishod.PORYADOK)
        def book(ya, dest):
            path, _, _ = ya.kniga.sobrat("ded", self.koren / dest)
            body = path.read_text()
            for part in ("Светлана", "1931", expected[target]):
                self.assertIn(part, body)
        book(self.ya, "book")
        self.zavesti()
        snap = Path(self.sn.po_raspisaniyu()["put"])
        dest = self.koren / "fresh"
        start = time.monotonic()
        self.assertEqual(snimki.vosstanovit(snap, self.klyuch, dest).ishod, Ishod.PORYADOK)
        restored = Yadro(Puti(dest / "nastroyki", dest / "dannye"))
        self.assertEqual(restored.zhurnal.proverit().ishod, Ishod.PORYADOK)
        self.assertEqual(lookup(restored, target)[0], source)
        recovered = {z["imya"]: hashlib.sha256((restored.puti.arhiv / z["arhiv"]).read_bytes()).hexdigest()
                     for z in restored.priyom.zapisi()}
        self.assertEqual(recovered, expected)
        book(restored, "book-restored")
        stats.update(restore_verify_s=time.monotonic()-start, files=len(recovered))
        print(json.dumps(stats))


if __name__ == "__main__":
    unittest.main()
