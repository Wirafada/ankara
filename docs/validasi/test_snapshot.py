import csv
import json
import unittest
from pathlib import Path
from cek import check, BERITA

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


class SnapshotTest(unittest.TestCase):
    def test_provinces(self):
        shapes = read(ROOT / "src/app/daerah/provinces.json")
        self.assertEqual(set(shapes), set(read(HERE / "iku.json")["values"]) - {"Nasional"})
        for path in shapes.values():
            self.assertTrue(path.startswith("M") and path.endswith("Z"))

    def test_events(self):
        events = read(HERE / "satwa.json")
        self.assertEqual(set(events), set(read(HERE / "panel.json")["regions"]))
        for event in events.values():
            self.assertTrue(event["url"].startswith("https://"))
            self.assertGreater(event["count"], 0)
            self.assertNotIn("population", event)

    def test_news(self):
        path = ROOT / "public/berita.csv"
        self.assertEqual(check(path, BERITA), [])
        with path.open(encoding="utf-8") as f:
            rows = list(csv.DictReader(f))
        self.assertEqual(len({r["judul"].casefold().strip() for r in rows}), 100)
        self.assertEqual({r["wilayah"] for r in rows}, set(read(HERE / "satwa.json")))
        self.assertFalse(any(x.startswith(("=", "-", "+", "@")) for r in rows for x in r.values()))
