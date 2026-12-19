"""Validasi dua CSV dan perbarui data tertanam di preview/index.html."""
import json
import math
from pathlib import Path
from urllib.parse import urlsplit

from audit import check, read, YEARS

ROOT = Path(__file__).parent
NAMES = ("Kalimantan Tengah", "DKI Jakarta", "Jawa Barat")
FIELDS = {"karhutla": ("ha", "2024"), "kualitas air": ("poin IKA", "2024"),
          "penduduk": ("jiwa", "2020")}


def build(rows, series):
    check(series)
    data = {name: {} for name in NAMES}
    for r in rows:
        name, k = r["wilayah"], r["indikator"]
        if name not in data or k not in FIELDS or k in data[name]:
            raise ValueError("Wilayah/indikator tidak dikenal atau ganda")
        if (r["satuan"], r["tanggal"]) != FIELDS[k]:
            raise ValueError("Satuan atau tahun salah")
        u = urlsplit(r["url"])
        if u.scheme != "https" or not (u.hostname or "").endswith(".go.id"):
            raise ValueError("Periksa URL sumber pemerintah")
        v = float(r["nilai"])
        if not math.isfinite(v) or v < 0 or (k == "penduduk" and not v.is_integer()):
            raise ValueError("Angka tidak valid")
        data[name][k] = v
    if any(set(block) != set(FIELDS) for block in data.values()):
        raise ValueError("Data dasar kurang")
    sources = {}
    for k in FIELDS:
        urls = {r["url"] for r in rows if r["indikator"] == k}
        if len(urls) != 1:
            raise ValueError("Tinjau sumber per provinsi sebelum menyatukan tautan")
        sources[k] = urls.pop()
    for r in series:
        block, k = data[r["wilayah"]], r["indikator"]
        values = [float(r[y]) if r[y] else None for y in YEARS]
        if values[-1] != block[k]:
            raise ValueError("Angka 2024 berbeda")
        block[k] = values
    return {"regions": data, "sources": sources, "years": YEARS}


if __name__ == "__main__":
    obj = build(read("historis.csv"), read("seri.csv"))
    payload = json.dumps(obj, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
    path = ROOT / "preview/index.html"
    html = path.read_text(encoding="utf-8")
    start = html.index("const panel = ") + len("const panel = ")
    end = html.index(";\n", start)
    path.write_text(html[:start] + payload.replace("<", "\\u003c") + html[end:], encoding="utf-8")

    (ROOT / "panel.json").write_text(payload + "\n", encoding="utf-8")
