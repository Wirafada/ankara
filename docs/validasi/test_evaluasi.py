import unittest
from evaluasi import ROOT, read, validate, score


class EvaluationTest(unittest.TestCase):
    def setUp(self):
        self.master = read(ROOT / "tinjauan.csv")
        self.a = read(ROOT / "riyan.csv")
        self.b = read(ROOT / "fadil.csv")

    def fill_synthetic(self):
        for i, (key, row) in enumerate({**self.a, **self.b}.items()):
            row.update(tanggal="2025-01-01", klaim="Uji", alasan="Uji",
                       bukti_primer="https://example.org", bantahan="Tidak ditemukan",
                       id_kejadian=key, label_manual="ABCD"[i % 4])

    def test_split(self):
        self.assertEqual(len(self.a), 50)
        self.assertEqual(len(self.b), 50)
        self.assertEqual({**self.a, **self.b}, self.master)
        with self.assertRaises(ValueError):
            validate(self.master, self.a, self.b)

    def test_duplicate_event(self):
        self.fill_synthetic()
        self.a["ANK-001"]["id_kejadian"] = "ank-100"
        with self.assertRaisesRegex(ValueError, "ganda"):
            validate(self.master, self.a, self.b)

    def test_metrics(self):
        self.fill_synthetic()
        truth = validate(self.master, self.a, self.b)
        self.assertEqual(score(truth, truth)["macro_f1"], 1)
        result = score(truth, {k:"A" for k in truth})
        self.assertEqual(result["akurasi"], result["mayoritas"])
        self.assertAlmostEqual(result["macro_f1"], .1)
        with self.assertRaises(ValueError):
            score(truth, {"ANK-001": "A"})

    def test_missing_class(self):
        self.fill_synthetic()
        for row in [*self.a.values(), *self.b.values()]:
            row["label_manual"] = "B"
        with self.assertRaisesRegex(ValueError, "kelas"):
            validate(self.master, self.a, self.b)


class DoubleReviewTest(unittest.TestCase):
    def setUp(self):
        from evaluasi import validate_double
        self.validate_double = validate_double
        self.master = read(ROOT / "tambahan.csv")
        self.a = read(ROOT / "riyan-tambahan.csv")
        self.b = read(ROOT / "fadil-tambahan.csv")
        for sheet in (self.a, self.b):
            for i, (key, row) in enumerate(sheet.items()):
                row.update(tanggal="2025-01-01", klaim="Uji", alasan="Uji",
                           bukti_primer="https://example.org", bantahan="Tidak ditemukan",
                           id_kejadian="x-" + key, label_manual="ABCD"[i % 4])

    def test_sheets_start_empty(self):
        self.assertEqual(len(self.master), 24)
        self.assertEqual(read(ROOT / "riyan-tambahan.csv"), self.master)
        self.assertEqual(read(ROOT / "fadil-tambahan.csv"), self.master)

    def test_agreement(self):
        truth, k, _ = self.validate_double(self.master, self.a, self.b, {})
        self.assertEqual(k, 1)
        self.assertEqual(set(truth.values()), set("ABCD"))

    def test_disagreement_needs_decision(self):
        key = "ANK-101"
        self.b[key]["label_manual"] = "D" if self.a[key]["label_manual"] != "D" else "A"
        with self.assertRaisesRegex(ValueError, "putusan"):
            self.validate_double(self.master, self.a, self.b, {})
        truth, k, _ = self.validate_double(self.master, self.a, self.b, {key: {"label_final": "C"}})
        self.assertEqual(truth[key], "C")
        self.assertLess(k, 1)

    def test_combined_requires_no_shared_event(self):
        from evaluasi import validate
        main = read(ROOT / "tinjauan.csv")
        a, b = read(ROOT / "riyan.csv"), read(ROOT / "fadil.csv")
        for i, (key, row) in enumerate({**a, **b}.items()):
            row.update(tanggal="2025-01-01", klaim="Uji", alasan="Uji",
                       bukti_primer="https://example.org", bantahan="Tidak ditemukan",
                       id_kejadian=key, label_manual="B")
        truth = validate(main, a, b, (self.master, self.a, self.b, {}))
        self.assertEqual(len(truth), 124)
        self.a["ANK-101"]["id_kejadian"] = self.b["ANK-101"]["id_kejadian"] = "ank-001"
        with self.assertRaisesRegex(ValueError, "ganda"):
            validate(main, a, b, (self.master, self.a, self.b, {}))
