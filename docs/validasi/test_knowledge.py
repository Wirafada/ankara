import sqlite3
import unittest
from knowledge import build, search


class EvidenceTest(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        build(self.db)

    def test_counts(self):
        for table, n in [("evidence", 212), ("lookup", 212), ("review_queue", 100)]:
            self.assertEqual(self.db.execute("SELECT count(*) FROM "+table).fetchone()[0], n)

    def test_sources(self):
        row, = search(self.db, "Jakarta IKU 2024")
        self.assertEqual(row["value"], 72.59)
        self.assertIn("kemenlh.go.id", row["source"])
        self.assertEqual(search(self.db, "Papua Tengah 2021 IKU"), [])
        self.assertEqual(search(self.db, "populasi orangutan"), [])
        self.assertEqual(search(self.db, "orangutan")[0]["unit"], "ekor per kegiatan")

    def test_isolation(self):
        self.assertEqual(search(self.db, "BPBPK"), [])
        self.assertEqual(search(self.db, '" OR *'), [])
        self.assertEqual(search(self.db, ""), [])
        self.assertEqual(self.db.execute("PRAGMA integrity_check").fetchone()[0], "ok")
