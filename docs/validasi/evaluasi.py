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


def check_row(key, row, master, events):
    if any(row[f] != master[key][f] for f in FIELDS[:5]):
        raise ValueError(f"{key}: metadata berubah")
    if not all(row.values()) or row["label_manual"] not in list(LABELS):
        raise ValueError(f"{key}: lengkapi penilaian manual")
    if date.fromisoformat(row["tanggal"]).isoformat() != row["tanggal"]:
        raise ValueError(f"{key}: tanggal harus YYYY-MM-DD")
    evidence = urlsplit(row["bukti_primer"])
    if evidence.scheme not in ("https", "http") or not evidence.hostname:
        raise ValueError(f"{key}: periksa URL bukti")


def kappa(first, second):
    """Cohen's kappa for two raters on the same items."""
    keys = sorted(first)
    n = len(keys)
    observed = sum(first[k] == second[k] for k in keys) / n
    pa, pb = Counter(first.values()), Counter(second.values())
    expected = sum(pa[c] * pb[c] for c in LABELS) / (n * n)
    return 1.0 if expected == 1 else (observed - expected) / (1 - expected)


def validate_double(master, first, second, decisions):
    """Both reviewers label all extra items; disagreements need a written decision."""
    if first.keys() != master.keys() or second.keys() != master.keys():
        raise ValueError("Lembar tambahan harus berisi semua ID ANK-101 dst.")
    events, labels_a, labels_b, truth = {}, {}, {}, {}
    for key in sorted(master):
        for row in (first[key], second[key]):
            check_row(key, row, master, {})
        event = first[key]["id_kejadian"].casefold()
        if event in events:
            raise ValueError(f"{key} dan {events[event]}: tinjau kejadian ganda")
        events[event] = key
        labels_a[key], labels_b[key] = first[key]["label_manual"], second[key]["label_manual"]
        if labels_a[key] == labels_b[key]:
            truth[key] = labels_a[key]
        elif decisions.get(key, {}).get("label_final") in list(LABELS):
            truth[key] = decisions[key]["label_final"]
        else:
            raise ValueError(f"{key}: label berbeda ({labels_a[key]} vs {labels_b[key]}), isi putusan-tambahan.csv")
    return truth, kappa(labels_a, labels_b), events


def validate(master, first, second, extra=None):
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
    if extra:
        more, _, extra_events = validate_double(*extra)
        for event, key in extra_events.items():
            if event in events:
                raise ValueError(f"{key} dan {events[event]}: tinjau kejadian ganda")
        truth.update(more)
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
    parser.add_argument("--tanpa-tambahan", action="store_true", help="abaikan 24 berita penilaian ganda")
    args = parser.parse_args()
    try:
        extra = None
        if not args.tanpa_tambahan:
            extra = (read(ROOT / "tambahan.csv"), read(ROOT / "riyan-tambahan.csv"),
                     read(ROOT / "fadil-tambahan.csv"), read(ROOT / "putusan-tambahan.csv", ["id", "label_final", "catatan"]))
            _, k, _ = validate_double(*extra)
            print(f"Kesepakatan dua penilai (Cohen's kappa) pada {len(extra[0])} berita: {k:.2f}")
        truth = validate(read(ROOT / "tinjauan.csv"), read(args.riyan), read(args.fadil), extra)
        print(f"Struktur {len(truth)} penilaian lengkap. Sebaran label: {dict(sorted(Counter(truth.values()).items()))}")
        if args.prediksi:
            rows = read(args.prediksi, ["id", "prediksi"])
            print(json.dumps(score(truth, {k: v["prediksi"] for k, v in rows.items()}), indent=2))
    except (OSError, ValueError) as exc:
        parser.error(str(exc))
