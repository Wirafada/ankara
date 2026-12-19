"""Build a browser snapshot from the evidence table only."""
import json
import sqlite3
from contextlib import closing
from pathlib import Path
from urllib.parse import urlsplit
from knowledge import build

OUT = Path(__file__).resolve().parents[2] / "src/app/chat/evidence.json"


def snapshot():
    with closing(sqlite3.connect(":memory:")) as db:
        build(db)
        db.row_factory = sqlite3.Row
        rows = [dict(row) for row in db.execute("SELECT * FROM evidence ORDER BY id")]
    sources = []
    for row in rows:
        url = row.pop("source")
        link = urlsplit(url)
        if link.scheme != "https" or not (link.hostname or "").endswith(".go.id"):
            raise ValueError(url)
        if url not in sources:
            sources.append(url)
        row["sourceIndex"] = sources.index(url)
    return {"sources": sources, "rows": rows}


if __name__ == "__main__":
    OUT.write_text(json.dumps(snapshot(), ensure_ascii=False, separators=(",", ":")) + "\n",
                   encoding="utf-8")
