import csv
import json
import unittest
from export_evidence import OUT, snapshot


class ExportTest(unittest.TestCase):
    def test_export_matches_database(self):
        data = json.loads(OUT.read_text(encoding="utf-8"))
        self.assertEqual(data, snapshot())
        self.assertEqual(len(data["rows"]), 212)
        self.assertFalse(any("antaranews" in x for x in data["sources"]))

    def test_blind_review(self):
        root = OUT.parents[3]
        with (root / "public/berita.csv").open(encoding="utf-8") as f:
            expected = {row["url"]: row["judul"] for row in csv.DictReader(f)}
        with (root / "docs/validasi/tinjauan.csv").open(encoding="utf-8") as f:
            rows = list(csv.DictReader(f))
        self.assertEqual(len(rows), 100)
        self.assertEqual(len({row["id"] for row in rows}), 100)
        self.assertEqual({r["url"]: r["judul"] for r in rows}, expected)
        for r in rows:
            self.assertNotIn("label", r)
            self.assertFalse(r["label_manual"] or r["alasan"])
