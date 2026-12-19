"""Regression checks for KLH/BPLH table 2.10."""
import json
import unittest
from pathlib import Path


class IkuTest(unittest.TestCase):
    def setUp(self):
        self.data = json.loads(Path(__file__).with_name("iku.json").read_text(encoding="utf-8"))
        self.rows = self.data["values"]
        self.national = self.rows.pop("Nasional")

    def test_coverage(self):
        self.assertEqual(self.data["years"], list(range(2020, 2025)))
        self.assertEqual(len(self.rows), 38)
        for row in self.rows.values():
            self.assertEqual(len(row), 5)
            for value in row:
                if value is not None:
                    self.assertIn(type(value), (float, int))
                    self.assertTrue(0 < value <= 100)

    def test_missing_cells(self):
        missing = {(name, year) for name, row in self.rows.items()
                   for year, value in zip(self.data["years"], row) if value is None}
        new = ["Papua Barat Daya", "Papua Selatan", "Papua Tengah", "Papua Pegunungan"]
        self.assertEqual(missing, {(name, year) for name in new for year in range(2020, 2023)})

    def test_reference(self):
        self.assertEqual(self.national, [87.2, 87.4, 88.1, 88.7, 90.1])
        for name, gap in [("DKI Jakarta", -17.51), ("Kalimantan Tengah", 2.61),
                          ("Jawa Barat", -6.42)]:
            self.assertAlmostEqual(self.rows[name][-1] - self.national[-1], gap)
