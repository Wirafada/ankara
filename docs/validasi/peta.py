"""Audit nama dan cakupan peta untuk peninjau desain. Tidak mengubah sumber."""
import json
from pathlib import Path

from cek import WILAYAH

path = Path(__file__).resolve().parents[2] / "public/aset/peta/indonesia-provinsi.geojson"
features = json.loads(path.read_text(encoding="utf-8"))["features"]
aliases = {"Jakarta Raya": "DKI Jakarta"}
names = [aliases.get(f["properties"]["name"], f["properties"]["name"]) for f in features]
print(f"{len(set(names))} nama unik dari {len(features)} fitur.")
if len(names) != len(set(names)):
    raise SystemExit("Ada nama ganda setelah penyamaan nama. Tinjau geometri.")
missing = set(WILAYAH) - set(names)
if missing:
    raise SystemExit("Wilayah MVP tidak ditemukan: " + ", ".join(sorted(missing)))
print("Nama tiga wilayah MVP ditemukan. Geometri belum diperiksa.")
if len(names) != 38:
    print("Gunakan catatan batas lama. Jangan klaim cakupan 38 provinsi.")
else:
    print("Periksa daftar resmi, lisensi, geometri dan tanggal sumber sebelum publikasi.")
