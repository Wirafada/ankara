"""Jalankan python -m unittest discover -s docs/validasi."""
import json
import unittest
from build_panel import ROOT, build, read


class PanelTest(unittest.TestCase):
    def setUp(self):
        self.rows = read("historis.csv")
        self.series = read("seri.csv")
        self.obj = build(self.rows, self.series)

    def test_order(self):
        self.assertEqual(build(self.rows[::-1], self.series[::-1]), self.obj)

    def test_missing_is_not_zero(self):
        dki = self.obj["regions"]["DKI Jakarta"]
        self.assertEqual(dki["karhutla"], [None]*4 + [0.51])

    def test_invalid_input(self):
        for field, val in [("satuan", "km"), ("nilai", "NaN"), ("nilai", "-1"),
                           ("tanggal", "2021"), ("url", "http://example.com"),
                           ("nilai", "234")]:
            with self.subTest(field=field, value=val), self.assertRaises(ValueError):
                build([{**self.rows[0], field: val}] + self.rows[1:], self.series)

    def test_incomplete_or_duplicate(self):
        for rows in (self.rows[:-1], self.rows + self.rows[:1]):
            with self.assertRaises(ValueError):
                build(rows, self.series)

    def test_nextjs_data(self):
        self.assertEqual(json.loads((ROOT / "panel.json").read_text(encoding="utf-8")), self.obj)

    def test_published_data(self):
        html = (ROOT / "preview/index.html").read_text(encoding="utf-8")
        self.assertEqual(json.loads(html.split("const panel = ")[1].split(";\n")[0]), self.obj)

    def test_count_and_sensitivity(self):
        reg = self.obj["regions"]
        self.assertEqual(sum(1 for row in reg.values() for k in ("karhutla","kualitas air")
                             for v in row[k] if v is not None), 23)
        for name, expected in [("Kalimantan Tengah", (-93.09,213.71)), ("Jawa Barat",(-60.53,126.86))]:
            v = reg[name]["karhutla"]
            self.assertEqual(tuple(round(100*(v[-1]/b - 1),2)
                                   for b in (v[-2],sorted(v[:3])[1])), expected)


if __name__ == "__main__":
    unittest.main()
