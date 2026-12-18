"""Buat templat kosong atau cek kelengkapan CSV riset, tanpa koneksi jaringan."""
import csv
import math
import sys
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

WILAYAH = ("Kalimantan Tengah", "DKI Jakarta", "Jawa Barat")
INDIKATOR = ("karhutla", "kualitas air", "satwa", "penduduk")
BERITA = "url judul wilayah bidang label alasan".split()
DATA = "wilayah indikator nilai satuan tanggal url".split()
PAIRS = {(w, i) for w in WILAYAH for i in INDIKATOR}


def template():
    for path, header in [("berita.csv", BERITA), ("wilayah.csv", DATA)]:
        if Path(path).exists():
            print("Dilewati karena sudah ada", path)
            continue
        with open(path, "x", encoding="utf-8", newline="") as file:
            out = csv.writer(file)
            out.writerow(header)
            if header == DATA:
                for w, i in sorted(PAIRS):
                    out.writerow([w, i, "", "", "", ""])


def check(path, header):
    errors, seen = [], set()
    with open(path, encoding="utf-8-sig", newline="") as file:
        reader = csv.DictReader(file)
        if reader.fieldnames != header:
            return ["Header harus " + ",".join(header)]
        for n, row in enumerate(reader, 2):
            try:
                if None in row or not all((v or "").strip() for v in row.values()):
                    raise ValueError("kolom kurang, berlebih atau kosong")
                r = {k: v.strip() for k, v in row.items()}
                u = urlsplit(r["url"])
                if u.scheme not in ("http", "https") or not u.hostname or any(c.isspace() for c in r["url"]):
                    raise ValueError("URL tidak valid")
                if header == BERITA:
                    key = (u.hostname, u.path.rstrip("/"), u.query)
                    if r["label"] not in set("ABCD"):
                        raise ValueError("label harus A, B, C atau D")
                else:
                    key = (r["wilayah"], r["indikator"])
                    if key not in PAIRS:
                        raise ValueError("wilayah atau indikator di luar templat")
                    if not math.isfinite(float(r["nilai"])):
                        raise ValueError("nilai harus angka terbatas")
                    period = r["tanggal"]
                    if len(period) == 4 and period.isascii() and period.isdigit():
                        date(int(period), 1, 1)  # cek tahun tanpa mengarang tanggal observasi
                    elif date.fromisoformat(period).isoformat() != period:
                        raise ValueError("format tahun YYYY atau tanggal YYYY-MM-DD")
                if key in seen:
                    raise ValueError("duplikat")
                seen.add(key)
            except ValueError as err:
                errors.append(f"Baris {n} — {err}")
    expected = 100 if header == BERITA else len(PAIRS)
    if len(seen) != expected:
        errors.append(f"{len(seen)}/{expected} baris unik lolos struktur")
        if header == DATA:
            errors.extend(f"Belum lengkap — {w} / {i}" for w, i in sorted(PAIRS - seen))
    return errors


if __name__ == "__main__":
    if sys.argv[1:] == ["init"]:
        template()
    elif len(sys.argv) == 3 and sys.argv[1] in ("berita", "wilayah"):
        errors = check(sys.argv[2], BERITA if sys.argv[1] == "berita" else DATA)
        print("\n".join(errors) or "Struktur lengkap. Periksa bukti dan label secara manual.")
        sys.exit(int(bool(errors)))
    else:
        sys.exit("python cek.py init | berita berita.csv | wilayah wilayah.csv")
