/**
 * Transliterasi huruf Latin → aksara Jawa (Hanacaraka), versi praktis untuk antarmuka.
 *
 * Aturan yang dipakai:
 * - vokal awal kata ditulis dengan ꦲ + sandhangan (gaya umum modern), vokal berderet disambung ꦪ/ꦮ
 * - "e" dibaca pepet (ꦼ); "é"/"è" taling (ꦺ); "o" taling tarung (ꦺ…ꦴ)
 * - konsonan mati: ng → cecak ꦁ, r → layar ꦂ, h → wignyan ꦃ, lainnya pangkon ꧀ (jadi pasangan bila diikuti konsonan)
 * - konsonan + r → cakra ꦿ, konsonan + y → pengkal ꦾ, n sebelum k/g → cecak
 * - f, v, z, kh, sy, gh memakai aksara rekan (tanda cecak telu ꦳)
 * - angka → angka Jawa, koma → ꧈, titik → ꧉
 * Hasil tetap perlu dicek penutur/ahli aksara sebelum dipakai untuk teks resmi.
 */

const C: Record<string, string> = {
  b: "ꦧ", c: "ꦕ", d: "ꦢ", dh: "ꦝ", f: "ꦥ꦳", g: "ꦒ", gh: "ꦒ꦳", h: "ꦲ", j: "ꦗ", k: "ꦏ", kh: "ꦏ꦳",
  l: "ꦭ", m: "ꦩ", n: "ꦤ", ng: "ꦔ", ny: "ꦚ", p: "ꦥ", q: "ꦏ", r: "ꦫ", s: "ꦱ", sy: "ꦱ꦳", t: "ꦠ",
  th: "ꦛ", v: "ꦮ꦳", w: "ꦮ", y: "ꦪ", z: "ꦗ꦳",
};
const V: Record<string, string> = { a: "", i: "ꦶ", u: "ꦸ", e: "ꦼ", "é": "ꦺ", "è": "ꦺ", "ê": "ꦼ", o: "ꦺꦴ" };
const PANGKON = "꧀", CECAK = "ꦁ", LAYAR = "ꦂ", WIGNYAN = "ꦃ", CAKRA = "ꦿ", PENGKAL = "ꦾ";
const DIGITS = "꧐꧑꧒꧓꧔꧕꧖꧗꧘꧙";
const DIGRAPHS = ["ng", "ny", "dh", "th", "kh", "sy", "gh"];

type Unit = { c?: string; v?: string };

function units(word: string): Unit[] {
  const out: Unit[] = [];
  const w = word.toLowerCase().replace(/x/g, "ks").replace(/ë/g, "e");
  for (let i = 0; i < w.length;) {
    const ch = w[i];
    if (ch in V) { out.push({ v: ch }); i++; continue; }
    const two = w.slice(i, i + 2);
    if (DIGRAPHS.includes(two)) { out.push({ c: two }); i += 2; continue; }
    if (ch in C) out.push({ c: ch });
    i++;
  }
  return out;
}

/** Konsonan mati di akhir kata atau sebelum konsonan lain. */
function dead(c: string, next?: string): string {
  if (c === "ng") return CECAK;
  if (c === "n" && (next === "k" || next === "g")) return CECAK;
  if (c === "r") return LAYAR;
  if (c === "h") return WIGNYAN;
  return C[c] + PANGKON;
}

function word(w: string): string {
  const u = units(w);
  let out = "", cluster: string[] = [], prevVowel: string | null = null, start = true;
  for (const unit of u) {
    if (unit.c) { cluster.push(unit.c); continue; }
    const v = unit.v!;
    let base: string;
    if (!cluster.length) {
      base = start ? "ꦲ" : prevVowel === "i" || prevVowel === "e" || prevVowel === "é" ? "ꦪ"
        : prevVowel === "u" || prevVowel === "o" ? "ꦮ" : "ꦲ";
    } else {
      let last = cluster.length - 1, medial = "";
      if (cluster.length >= 2 && (cluster[last] === "r" || cluster[last] === "y") && !["r", "h", "ng"].includes(cluster[last - 1])) {
        medial = cluster[last] === "r" ? CAKRA : PENGKAL;
        last--;
      }
      for (let k = 0; k < last; k++) out += dead(cluster[k], cluster[k + 1]);
      base = C[cluster[last]] + medial;
    }
    out += v === "o" ? base + "ꦺꦴ" : base + V[v];
    cluster = []; prevVowel = v; start = false;
  }
  cluster.forEach((c, k) => { out += dead(c, cluster[k + 1]); });
  return out;
}

const SKIP = /(\{[^{}]*\}|https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+|\S*[\/_]\S*)/;

/** Ubah teks Latin menjadi aksara Jawa. Placeholder {nama}, tautan, email dan kode dibiarkan. */
export function toAksara(text: string): string {
  return text.split(SKIP).map((part, i) => {
    if (i % 2 === 1) return part;
    return part.replace(/[A-Za-zÀ-ÿ]+|\d|[.,]/g, m => {
      if (/^\d$/.test(m)) return DIGITS[Number(m)];
      if (m === ",") return "꧈";
      if (m === ".") return "꧉";
      return word(m);
    });
  }).join("");
}

/** Nama ANKARA dalam aksara Jawa (dipakai sebagai ornamen identitas). */
export const ANKARA_AKSARA = "ꦲꦁꦏꦫ";
