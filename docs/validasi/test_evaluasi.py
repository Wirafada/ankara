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
