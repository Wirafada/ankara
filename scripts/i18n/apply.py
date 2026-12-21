"""Bangun messages/<lang>.json dari berkas terjemahan baris-bernomor (scripts/i18n/<lang>.tsv).
Format: <nomor>\t<teks>. Nomor = urutan kunci teks di messages/en.json (lihat keys()).
Kunci yang tidak diterjemahkan otomatis memakai teks Indonesia (lihat merge di src/app/ui/locale.ts)."""
import json, re, sys, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
base = json.loads((root/'messages/id.json').read_text())
def keys(node, path=()):
    if isinstance(node, dict):
        for k, v in node.items(): yield from keys(v, path+(k,))
    elif isinstance(node, list):
        for i, v in enumerate(node): yield from keys(v, path+(i,))
    elif isinstance(node, str): yield path
order = list(keys(base))
def build(lang):
    rows = {}
    for line in (root/f'scripts/i18n/{lang}.tsv').read_text().splitlines():
        if not line.strip() or line.startswith('#'): continue
        n, text = line.split('\t', 1)
        rows[int(n)] = text.replace('\\n', '\n')
    out = {}
    for n, path in enumerate(order, 1):
        if n not in rows: continue
        cur = out
        for i, k in enumerate(path):
            last = i == len(path)-1
            nxt = path[i+1] if not last else None
            if isinstance(k, int):
                while len(cur) <= k: cur.append(None)
                if last: cur[k] = rows[n]
                else:
                    if cur[k] is None: cur[k] = [] if isinstance(nxt, int) else {}
                    cur = cur[k]
            else:
                if last: cur[k] = rows[n]
                else: cur = cur.setdefault(k, [] if isinstance(nxt, int) else {})
    # isi celah array dengan null supaya urutan tetap (null = pakai teks Indonesia)
    (root/f'messages/{lang}.json').write_text(json.dumps(out, ensure_ascii=False, indent=2)+'\n')
    print(lang, len(rows), 'teks')
if __name__ == '__main__':
    for lang in sys.argv[1:]: build(lang)
