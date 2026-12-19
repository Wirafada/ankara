"""SQLite FTS5 evidence store. Run from the project root with Python 3.10+."""
import argparse
import csv
import json
import re
import sqlite3
from pathlib import Path

HERE = Path(__file__).resolve().parent


def read(name):
    return json.loads((HERE / name).read_text(encoding="utf-8"))


def build(db):
    db.executescript("""
    CREATE TABLE evidence (
      id INTEGER PRIMARY KEY, region TEXT NOT NULL, indicator TEXT NOT NULL,
      period TEXT NOT NULL, value REAL NOT NULL, unit TEXT NOT NULL,
      source TEXT NOT NULL CHECK(source LIKE 'https://%'), scope TEXT NOT NULL,
      UNIQUE(region, indicator, period)
    );
    CREATE VIRTUAL TABLE lookup USING fts5(region, indicator, period);
    CREATE TABLE review_queue (
      url TEXT PRIMARY KEY, title TEXT NOT NULL, region TEXT NOT NULL,
      topic TEXT NOT NULL, suggested TEXT CHECK(suggested IN ('A','B','C','D')),
      rationale TEXT NOT NULL, status TEXT DEFAULT 'pending' CHECK(status='pending')
    );
    PRAGMA user_version = 1;
    """)
    def add(region, indicator, period, value, unit, source, scope="provinsi"):
        if value is not None:
            db.execute("INSERT INTO evidence VALUES(NULL,?,?,?,?,?,?,?)",
                       (region, indicator, period, value, unit, source, scope))

    air = read("iku.json")
    for region, values in air["values"].items():
        for year, number in zip(air["years"], values, strict=True):
            add(region, "IKU kualitas udara", year, number, "poin", air["source"],
                "nasional" if region == "Nasional" else "provinsi")
    panel = read("panel.json")
    for region, fields in panel["regions"].items():
        for key, title, unit in [("karhutla", "karhutla luas terbakar", "ha"),
                                 ("kualitas air", "IKA kualitas air", "poin")]:
            for year, number in zip(panel["years"], fields[key], strict=True):
                add(region, title, year, number, unit, panel["sources"][key])
        add(region, "penduduk sensus", 2020, fields["penduduk"], "jiwa", panel["sources"]["penduduk"])
    for region, event in read("satwa.json").items():
        add(region, "pelepasliaran " + event["species"], event["date"], event["count"],
            "ekor per kegiatan", event["url"], event["place"] + " (satu kegiatan)")
    db.execute("INSERT INTO lookup(rowid,region,indicator,period) SELECT id,region,indicator,period FROM evidence")
    with (HERE.parents[1] / "public/berita.csv").open(encoding="utf-8") as file:
        for row in csv.DictReader(file):
            db.execute("INSERT INTO review_queue VALUES(?,?,?,?,?,?,'pending')",
                       tuple(row[k] for k in ("url","judul","wilayah","bidang","label","alasan")))
    db.commit()


def search(db, query):
    terms = re.findall(r"\w+", query.casefold())
    if not terms or len(terms) > 20:
        return []
    expression = " AND ".join('"' + word + '"' for word in terms)
    result = db.execute("""SELECT e.* FROM lookup JOIN evidence e ON e.id=lookup.rowid
        WHERE lookup MATCH ? ORDER BY rank, e.period DESC, e.id LIMIT 10""", (expression,))
    return [dict(zip([x[0] for x in result.description], row)) for row in result]


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("path", type=Path)
    parser.add_argument("--search")
    args = parser.parse_args()
    if args.search is None:
        with args.path.open("xb"):
            pass
        with sqlite3.connect(args.path) as db:
            build(db)
    else:
        with sqlite3.connect(args.path.resolve().as_uri()+"?mode=ro", uri=True) as db:
            print(json.dumps(search(db, args.search), ensure_ascii=False, indent=2))
