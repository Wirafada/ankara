"""Validate the team's two blind review sheets before scoring predictions."""
import argparse
import csv
from collections import Counter
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
LABELS = "ABCD"
FIELDS = "id url judul wilayah topik tanggal klaim bukti_primer bantahan label_manual alasan id_kejadian".split()


def read(path, fields=FIELDS):
    with open(path, encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        if reader.fieldnames != fields:
            raise ValueError(f"{path}: header tidak cocok")
        rows = list(reader)
    result = {}
    for n, row in enumerate(rows, 2):
        if None in row or None in row.values() or not row["id"] or row["id"] in result:
            raise ValueError(f"{path}: baris {n} tidak lengkap atau ID ganda")
        result[row["id"]] = {k: v.strip() for k, v in row.items()}
    return result


def validate(master, first, second):
    events = {}
    truth = {}
    for sheet, start in [(first, 1), (second, 51)]:
        expected = {f"ANK-{i:03}" for i in range(start, start + 50)}
        if sheet.keys() != expected:
            raise ValueError(f"Periksa pembagian ID mulai ANK-{start:03}")
        for key, row in sheet.items():
            if any(row[f] != master[key][f] for f in FIELDS[:5]):
                raise ValueError(f"{key}: metadata berubah")
            if not all(row.values()) or row["label_manual"] not in list(LABELS):
                raise ValueError(f"{key}: lengkapi penilaian manual")
            if date.fromisoformat(row["tanggal"]).isoformat() != row["tanggal"]:
                raise ValueError(f"{key}: tanggal harus YYYY-MM-DD")
            event = row["id_kejadian"].casefold()
            if event in events:
                raise ValueError(f"{key} dan {events[event]}: tinjau kejadian ganda")
            events[event] = key
            evidence = urlsplit(row["bukti_primer"])
            if evidence.scheme not in ("https", "http") or not evidence.hostname:
                raise ValueError(f"{key}: periksa URL bukti")
            truth[key] = row["label_manual"]
    if set(truth.values()) != set(LABELS):
        raise ValueError("Belum semua kelas terwakili. Perluas sampel tanpa memaksakan label.")
    return truth


def score(truth, predicted):
    if truth.keys() != predicted.keys() or set(predicted.values()) - set(LABELS):
        raise ValueError("Periksa ID atau prediksi A–D")
    matrix = Counter((v, predicted[k]) for k, v in truth.items())
    support = Counter(truth.values())
    outputs = Counter(predicted.values())
    f1 = {k: 2 * matrix[k, k] / (support[k] + outputs[k]) for k in LABELS}
    return {
        "akurasi": sum(matrix[k, k] for k in LABELS) / len(truth),
        "mayoritas": max(support.values()) / len(truth),
        "macro_f1": sum(f1.values()) / len(LABELS),
        "f1": f1,
        "matriks": {k: {j: matrix[k, j] for j in LABELS} for k in LABELS},
    }


if __name__ == "__main__":
    import json
    parser = argparse.ArgumentParser()
    parser.add_argument("riyan")
    parser.add_argument("fadil")
    parser.add_argument("--prediksi")
    args = parser.parse_args()
    try:
        truth = validate(read(ROOT / "tinjauan.csv"), read(args.riyan), read(args.fadil))
        print("Struktur 100 penilaian lengkap. Moderator tetap perlu meninjau isi.")
        if args.prediksi:
            rows = read(args.prediksi, ["id", "prediksi"])
            print(json.dumps(score(truth, {k: v["prediksi"] for k, v in rows.items()}), indent=2))
    except (OSError, ValueError) as exc:
        parser.error(str(exc))
