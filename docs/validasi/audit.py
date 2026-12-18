"""Audit seri.csv dengan Python 3.10+, tanpa dependensi. Sumber di METODE.md."""
import csv
from decimal import Decimal as D
from itertools import permutations
from pathlib import Path
from statistics import median

ROOT = Path(__file__).parent
YEARS = list(map(str, range(2020, 2025)))
UNITS = {"karhutla": "ha", "kualitas air": "poin IKA"}


def read(name):
    with (ROOT / name).open(encoding="utf8", newline="") as f:
        return list(csv.DictReader(f))


def score(values):
    return sum((b > a) - (b < a) for i, a in enumerate(values) for b in values[i+1:])


def exact(values):
    # Dua sisi. Acuan eksploratif dengan asumsi pertukaran urutan tahun.
    scores = [abs(score(seq)) for seq in permutations(values)]
    return sum(s >= abs(score(values)) for s in scores) / len(scores)


def check(rows):
    base = {(r["wilayah"], r["indikator"]): D(r["nilai"])
            for r in read("historis.csv") if r["tanggal"] == "2024"}
    seen = set()
    for r in rows:
        w, k = key = r["wilayah"], r["indikator"]
        if key in seen or key not in base or r["satuan"] != UNITS[k]:
            raise ValueError(key)
        seen.add(key)
        for year in YEARS:
            missing = (k == "kualitas air" and year == "2020") or (
                w == "DKI Jakarta" and k == "karhutla" and year != "2024")
            if missing != (r[year] == ""):
                raise ValueError((key, year))
            if missing:
                continue
            v = D(r[year])
            if not v.is_finite() or v < 0 or (k == "kualitas air" and v > 100):
                raise ValueError((key, year, v))
            if year == "2024" and v != base[key]:
                raise ValueError("Tidak cocok dengan historis.csv")
    if seen != set(base):
        raise ValueError("Seri kurang")


if __name__ == "__main__":
    rows = read("seri.csv")
    check(rows)
    for r in rows:
        v = [D(r[y]) for y in YEARS if r[y]]
        print(r["wilayah"], r["indikator"], "n", len(v))
        if len(v) < 4:
            print("Tidak cukup tahun")
            continue
        print("median", median(v), "delta terakhir", v[-1]-v[-2],
              "p eksak", round(exact(v), 4))
        if r["indikator"] == "karhutla":
            for baseline in (v[-2], median(v[:-2])):
                if baseline > 0:
                    print("perubahan (%)", round(100 * (v[-1]/baseline - 1), 2))
