import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
const db = new PGlite();
const q = (s, p) => db.query(s, p);
await db.exec(`
create schema auth; create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$ select null::uuid $$;
create role anon; create role authenticated; create role service_role;
create table public.profiles(id uuid primary key references auth.users(id), display_name text, role text default 'user', avatar_url text);
alter table public.profiles add constraint profiles_role_check check (role in ('user','contributor','moderator','reviewer','admin'));
create table public.activity(id bigint generated always as identity primary key, user_id uuid, kind text, ref text, title text, url text, meta jsonb default '{}', created_at timestamptz default now());
`);
const m7 = readFileSync(new URL("../migrations/", import.meta.url).pathname + "007_tulisan.sql", "utf8").replace(/create policy[^;]+;/g, "").replace(/drop policy[^;]+;/g, "");
const m8 = readFileSync(new URL("../migrations/", import.meta.url).pathname + "008_donasi_penyaluran_papan.sql", "utf8").replace(/create policy[^;]+;/g, "").replace(/drop policy[^;]+;/g, "");
await db.exec(m7); await db.exec(m8);
const A = "00000000-0000-0000-0000-00000000000a", R = "00000000-0000-0000-0000-00000000000b", U = "00000000-0000-0000-0000-00000000000c", O = "00000000-0000-0000-0000-00000000000d";
for (const id of [A, R, U, O]) { await q("insert into auth.users values($1)", [id]); }
await q("insert into public.profiles(id,display_name,role) values($1,'Wira','admin'),($2,'Fikri','reviewer'),($3,'Sari','user'),($4,'Pak Org','organizer')", [A, R, U, O]);
let n = 0; const ok = (c, m) => { n++; console.log((c ? "✓ " : "✗ GAGAL ") + m); if (!c) process.exitCode = 1; };
// rekening: pembuat tak bisa aktifkan sendiri
const ch = (await q("insert into payment_channels(kind,label,bank_name,account_name,account_number,created_by) values('bank','BRI Tim','BRI','Tim ANKARA','0123 4567 890',$1) returning id", [A])).rows[0].id;
ok((await q("select ankara_channel_activate($1,$2) r", [ch, A])).rows[0].r === false, "pembuat rekening tidak bisa mengaktifkan sendiri");
ok((await q("select ankara_channel_activate($1,$2) r", [ch, R])).rows[0].r === true, "staf lain bisa mengaktifkan rekening");
ok((await q("select ankara_channel_activate($1,$2) r", [ch, R])).rows[0].r === false, "aktivasi kedua ditolak");
// donasi online
const ins = (code, extra) => q(`insert into donations(code,access_hash,program,kind,amount,unique_add,books,channel,method,source,status,idempotency,user_id,show_name,donor_name,created_by)
  values($1,'h',$2,$3,$4,$5,$6,$7,$8,$9,$10,gen_random_uuid(),$11,$12,$13,$14) returning id`, [code, extra.program ?? "gambut", extra.kind ?? "dana", extra.amount ?? null, extra.ua ?? 0, extra.books ?? null, extra.ch ?? null, extra.method ?? "bank", extra.source ?? "online", extra.status ?? "menunggu_verifikasi", extra.user ?? null, extra.show ?? false, extra.name ?? null, extra.by ?? null]);
const d1 = (await ins("AK-AAAAAA", { amount: 100000, ua: 123, ch, user: U, show: true, name: "Sari" })).rows[0].id;
ok((await q("select ankara_donation_decide($1,$2,'terverifikasi',null,null,null) r", [d1, A])).rows[0].r === false, "verifikasi tanpa nominal diterima ditolak");
ok((await q("select ankara_donation_decide($1,$2,'terverifikasi',null,null,null) r", [d1, U])).rows[0].r === false, "donatur tidak bisa memverifikasi donasinya sendiri");
ok((await q("select ankara_donation_decide($1,$2,'terverifikasi',100123,null,null) r", [d1, A])).rows[0].r === true, "admin memverifikasi donasi online");
ok((await q("select ankara_donation_decide($1,$2,'ditolak',null,null,'salah') r", [d1, R])).rows[0].r === false, "donasi yang sudah diverifikasi tidak bisa diubah");
// manual: pencatat ≠ pemverifikasi
const d2 = (await ins("AK-BBBBBB", { amount: 500000, method: "tunai", source: "manual", by: A })).rows[0].id;
ok((await q("select ankara_donation_decide($1,$2,'terverifikasi',500000,null,null) r", [d2, A])).rows[0].r === false, "pencatat donasi manual tidak bisa memverifikasinya");
ok((await q("select ankara_donation_decide($1,$2,'terverifikasi',500000,null,null) r", [d2, R])).rows[0].r === true, "staf lain memverifikasi donasi manual");
let bad = false; try { await ins("AK-CCCCCC", { amount: 5000 }); } catch { bad = true; } ok(bad, "nominal di bawah Rp10.000 ditolak database");
bad = false; try { await ins("AK-DDDDDD", { kind: "dana", amount: 50000, books: 3 }); } catch { bad = true; } ok(bad, "donasi uang tidak boleh berisi buku");
// buku
const d3 = (await ins("AK-EEEEEE", { program: "buku", kind: "buku", books: 20, method: "barang", user: U, show: true, name: "Sari" })).rows[0].id;
ok((await q("select ankara_donation_decide($1,$2,'terverifikasi',null,18,null) r", [d3, R])).rows[0].r === true, "buku diterima 18 dari 20 dijanjikan");
// penyaluran
const photos = JSON.stringify([{ src: "data:image/jpeg;base64,/9j/", caption: "x" }]);
const x1 = (await q("insert into distributions(program,title,occurred,amount,books,recipient,location,description,photos,created_by) values('gambut','Sekat kanal desa',current_date,700000,0,'Kelompok Tani Maju','Desa X, Pulang Pisau','Pembelian bahan sekat kanal untuk tiga titik rawan.',$1,$2) returning id", [photos, O])).rows[0].id;
ok((await q("select ankara_distribution_review($1,$2,'disetujui','cocok dengan nota') r", [x1, R])).rows[0].r === false, "penyaluran melebihi saldo (Rp700.000 > Rp600.123) ditolak");
const x2 = (await q("insert into distributions(program,title,occurred,amount,books,recipient,location,description,photos,created_by) values('gambut','Sekat kanal desa',current_date,600000,0,'Kelompok Tani Maju','Desa X, Pulang Pisau','Pembelian bahan sekat kanal untuk tiga titik rawan.',$1,$2) returning id", [photos, A])).rows[0].id;
ok((await q("select ankara_distribution_review($1,$2,'disetujui','cocok dengan nota') r", [x2, A])).rows[0].r === false, "pengunggah tidak bisa menyetujui laporannya sendiri");
ok((await q("select ankara_distribution_review($1,$2,'disetujui','cocok dengan nota') r", [x2, R])).rows[0].r === true, "pemeriksa menyetujui penyaluran sesuai saldo");
const x3 = (await q("insert into distributions(program,title,occurred,amount,books,recipient,location,description,photos,created_by) values('buku','Kirim buku ke taman baca',current_date,0,19,'Taman Baca Y','Kec. Z','Pengiriman buku cerita anak ke taman baca desa.',$1,$2) returning id", [photos, O])).rows[0].id;
ok((await q("select ankara_distribution_review($1,$2,'disetujui','ok sesuai foto') r", [x3, R])).rows[0].r === false, "menyalurkan 19 buku padahal diterima 18 ditolak");
bad = false; try { await q("insert into distributions(program,title,occurred,amount,books,recipient,location,description,photos,created_by) values('buku','Tanpa foto',current_date,0,1,'X Y Z','Kec. Z','Deskripsi yang cukup panjang di sini.','[]',$1)", [O]); } catch { bad = true; } ok(bad, "laporan penyaluran tanpa foto ditolak");
// papan
await q("insert into posts(author_id,title,content,status,published_at,views,ad_views,ads_mode) values($1,'Tulisan satu','{}','published',now(),40,12,'platform')", [U]);
await q("insert into activity(user_id,kind,ref,title) select $1,'view','a'||g,'x' from generate_series(1,45) g", [R]);
for (const b of ["keseluruhan", "dana", "buku", "tulis", "iklan", "baca"]) {
  const r = (await q("select * from ankara_board($1,'1970-01-01')", [b])).rows;
  console.log("  papan", b, JSON.stringify(r.map(x => [x.user_id.slice(-1), Number(x.score)])));
}
const baca = (await q("select * from ankara_board('baca','1970-01-01')")).rows[0];
ok(Number(baca.score) === 30, "baca dibatasi 30 per hari (45 → 30)");
const all = (await q("select * from ankara_board('keseluruhan','1970-01-01')")).rows;
ok(all.length === 2 && Number(all[0].score) > 0, "papan keseluruhan menggabungkan persentil");
const logs = (await q("select count(*)::int n from audit_donasi")).rows[0].n; ok(logs >= 5, "setiap keputusan tercatat di log audit (" + logs + ")");
console.log(n, "uji selesai");
