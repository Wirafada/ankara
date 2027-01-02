// Uji kontrak API tanpa database: autentikasi, validasi masukan, dan metode. Jalankan: BASE=http://localhost:3000 node scripts/api-smoke.mjs
const BASE = process.env.BASE ?? "http://localhost:3000";
const cases = [
  // [metode, path, body, status yang diharapkan, catatan]
  ["GET", "/api/health", null, [200], "health selalu menjawab"],
  ["GET", "/api/badges", null, [200], "daftar lencana tanpa database"],
  ["GET", "/api/badges?user_id=bukan-uuid", null, [400], "user_id divalidasi"],
  ["GET", "/api/campaigns?status=draft", null, [400], "draf kampanye tidak bisa dibaca publik"],
  ["GET", "/api/entries?limit=999", null, [400], "limit dibatasi"],
  ["GET", "/api/entries/bukan-uuid", null, [400], "id entri divalidasi"],
  ["GET", "/api/titik-panas", null, process.env.NO_DB ? [503] : [200], "titik panas: tanpa database gagal jelas, bukan angka contoh"],
  ["GET", "/api/kurasi/terbit", null, process.env.NO_DB ? [503] : [200], "hasil kurasi terbit: tanpa database gagal jelas"],
  ["POST", "/api/tanya", "{}", [400, 429], "tanya tanpa pertanyaan"],
  ["POST", "/api/agent/ask", "{\"query\":\"sulawesi\"}", [200, 429], "gelembung Tanya ANKARA menjawab"],
  ["POST", "/api/agent/ask", "{}", [400, 429], "gelembung: pertanyaan divalidasi"],
  ["POST", "/api/tulis", "{}", [400, 429], "asisten tulis tanpa naskah"],
  ["POST", "/api/saring", "{\"region\":1}", [400], "saring divalidasi"],
  ["POST", "/api/tulisan/bukan-uuid/baca", null, [400], "hitung baca: id divalidasi"],
  ["POST", "/api/tulisan/bukan-uuid/iklan", null, [400], "hitung iklan: id divalidasi"],
  ["POST", "/api/tulisan/bukan-uuid/laporan", "{}", [400], "lapor tulisan divalidasi"],
  ["GET", "/api/donasi/status?kode=AK-XXXXXX&t=salah", null, [400, 404, 500, 503], "status donasi butuh token benar"],
  ["POST", "/api/donasi", "{}", [400, 429], "janji donasi divalidasi"],
  ["POST", "/api/donasi/bukti", "{}", [400], "bukti divalidasi"],
  // butuh login
  ...[["GET", "/api/donasi/kelola"], ["POST", "/api/donasi/kelola"], ["GET", "/api/admin/tulisan"], ["GET", "/api/admin/reports"], ["GET", "/api/admin/citizen-reports"],
      ["POST", "/api/approvals"], ["GET", "/api/approvals"], ["POST", "/api/agent/curate"], ["GET", "/api/agent/status"], ["POST", "/api/campaigns"], ["PATCH", "/api/campaigns/00000000-0000-0000-0000-000000000000"],
      ["POST", "/api/citizen-reports"], ["GET", "/api/entries/bookmark"], ["POST", "/api/entries/bookmark"], ["GET", "/api/tulisan/draft"], ["POST", "/api/tulisan"], ["POST", "/api/papan"], ["GET", "/api/papan?saya=1"]]
    .map(([m, p]) => [m, p, m === "GET" ? null : "{}", [401], "tanpa login ditolak"]),
  ["POST", "/api/donasi/kelola", "{}", process.env.NO_DB ? [401, 500] : [401], "token palsu ditolak", { Authorization: "Bearer palsu" }],
  // cron hanya dengan rahasia
  ...["compute-index", "ingest-firms", "ingest-ispu", "ingest-rss"].flatMap(c => ["POST", "GET"].map(m => [m, "/api/cron/" + c, null, [401, 403], `cron ${m} tanpa rahasia ditolak`])),
  ["DELETE", "/api/donasi", null, [405], "metode lain ditolak"],
];
let bad = 0;
for (const [m, p, body, want, note, headers] of cases) {
  let s = 0;
  try { s = (await fetch(BASE + p, { method: m, body, headers: { ...(body ? { "content-type": "application/json" } : {}), ...(headers ?? {}) } })).status; } catch { s = -1; }
  const pass = want.includes(s);
  if (!pass) bad++;
  console.log(`${pass ? "✓" : "✗"} ${m} ${p} → ${s} (${note}${pass ? "" : ", harusnya " + want.join("/")})`);
}
console.log(`${cases.length - bad}/${cases.length} lulus`);
process.exitCode = bad ? 1 : 0;
