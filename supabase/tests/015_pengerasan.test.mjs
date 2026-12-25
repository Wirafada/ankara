// Uji migrasi 011 (trigger kampanye), 014 (persetujuan laporan, empat mata) dan 015 (pengerasan) di PGlite.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
const db = new PGlite();
const q = (s, p) => db.query(s, p);
const mig = f => readFileSync(new URL("../migrations/" + f, import.meta.url), "utf8");
await db.exec(`
create schema auth; create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create function auth.role() returns text language sql stable as $$ select 'authenticated' $$;
create role anon; create role authenticated; create role service_role;
create table public.profiles(id uuid primary key, role text default 'user');
create table public.regions(id text primary key);
create table public.entries(id uuid primary key default gen_random_uuid(), status text, credibility char(1));
create table public.approvals(id uuid primary key default gen_random_uuid(), kind text, target_id uuid, decided_by uuid, decision text, reason text, decided_at timestamptz);
create table public.reports(id uuid primary key default gen_random_uuid(), status text default 'draft');
create table public.audit_log(id uuid primary key default gen_random_uuid(), actor_id uuid, actor_kind text, action text, target text, detail jsonb default '{}', created_at timestamptz default now());
create table public.activity(id bigint generated always as identity primary key, user_id uuid, kind text, ref text, title text, created_at timestamptz default now());
alter table public.activity add constraint activity_kind_check check (kind in ('view','like','ask','contribution'));
create table public.posts(id uuid primary key default gen_random_uuid(), author_id uuid, status text);
alter table public.posts add constraint posts_status_check check (status in ('review','published','rejected','withdrawn'));
alter table public.activity enable row level security;
create policy "activity read own" on public.activity for select using (user_id = auth.uid());
create policy "activity add own" on public.activity for insert with check (user_id = auth.uid() and auth.role() = 'authenticated');
create function public.count_ad_view(p uuid) returns void language sql security definer as $$ select $$;
`);
for (const f of ["011_campaigns.sql", "013_rate_limits.sql", "014_reports_created_by.sql", "015_pengerasan.sql"]) await db.exec(mig(f));
await db.exec(mig("015_pengerasan.sql")); // harus aman dijalankan dua kali
let n = 0; const ok = (c, m) => { n++; console.log((c ? "✓ " : "✗ GAGAL ") + m); if (!c) process.exitCode = 1; };
const A = "00000000-0000-0000-0000-00000000000a", B = "00000000-0000-0000-0000-00000000000b";
await q("insert into auth.users values ($1),($2)", [A, B]); await q("insert into regions values ('62')");

// 011
const eC = (await q("insert into entries(status,credibility) values('approved','C') returning id")).rows[0].id;
const eA = (await q("insert into entries(status,credibility) values('approved','A') returning id")).rows[0].id;
const camp = (e) => q("insert into campaigns(title,description,region_id,entry_id,created_by) values('Jaga gambut Kalteng','Pemetaan titik rawan bersama warga desa.','62',$1,$2) returning id", [e, A]);
let bad = false; try { await camp(eC); } catch { bad = true; } ok(bad, "kampanye dari entri berlabel C ditolak");
ok((await camp(eA)).rows.length === 1, "kampanye dari entri A diterima");

// 014
const rep = (await q("insert into reports(created_by) values($1) returning id", [A])).rows[0].id;
const ap = (await q("insert into approvals(kind,target_id) values('report',$1) returning id", [rep])).rows[0].id;
ok((await q("select ankara_approve_report($1,$2,'approve','ok') r", [ap, A])).rows[0].r.ok === false, "pembuat laporan tidak bisa menyetujui sendiri");
ok((await q("select ankara_approve_report($1,$2,'approve','sesuai bukti') r", [ap, B])).rows[0].r.ok === true, "orang lain bisa menyetujui laporan");
ok((await q("select count(*)::int n from audit_log where target = 'reports:' || $1", [rep])).rows[0].n === 1, "persetujuan laporan tercatat di audit_log (kolom target/detail)");
ok((await q("select ankara_approve_report($1,$2,'reject','x') r", [ap, B])).rows[0].r.ok === false, "keputusan kedua ditolak");
const ex = await q("select has_function_privilege('anon','ankara_approve_report(uuid,uuid,text,text)','execute') a, has_function_privilege('authenticated','ankara_approve_report(uuid,uuid,text,text)','execute') b");
ok(!ex.rows[0].a && !ex.rows[0].b, "ankara_approve_report tidak bisa dipanggil anon/authenticated");

// 015 batas laju
const hit = () => q("select * from ankara_hit('t:1', 3, 60)").then(r => r.rows[0]);
const h = [await hit(), await hit(), await hit(), await hit()];
ok(h[0].allowed && h[2].allowed && !h[3].allowed && h[3].remaining === 0, "ankara_hit mengizinkan 3 lalu menolak yang ke-4");
await q("update rate_limits set reset_at = now() - interval '1 second' where id='t:1'");
ok((await hit()).allowed, "jendela baru setelah reset_at lewat");
ok((await q("select * from ankara_hit(null, 3, 60)")).rows[0].allowed === false, "kunci kosong ditolak");
ok(!(await q("select has_function_privilege('anon','ankara_hit(text,int,int)','execute') a")).rows[0].a, "ankara_hit hanya untuk server");
ok(!(await q("select has_function_privilege('anon','count_ad_view(uuid)','execute') a")).rows[0].a, "count_ad_view tidak lagi bisa dipanggil anon");
// draf & penanda
await q("insert into posts(author_id,status) values($1,'draft')", [A]); ok(true, "status draft diterima posts");
await q("insert into activity(user_id,kind,ref,title) values($1,'bookmark','e1','Entri')", [A]);
bad = false; try { await q("insert into activity(user_id,kind,ref,title) values($1,'bookmark','e1','Entri')", [A]); } catch (e) { bad = e.code === "23505"; } ok(bad, "penanda yang sama ditolak dengan 23505");
// RLS initplan
const pol = (await q("select qual, with_check from pg_policies where tablename='activity' order by policyname")).rows;
ok(pol.every(p => !/(^|[^t] )auth\.uid\(\)/.test((p.qual ?? "") + (p.with_check ?? "")) || /select auth\.uid\(\)/i.test((p.qual ?? "") + (p.with_check ?? ""))), "kebijakan RLS memakai (select auth.uid())");
ok(!/\(select \(select/i.test(pol.map(p => (p.qual ?? "") + (p.with_check ?? "")).join(" ")), "dijalankan dua kali tidak membungkus ganda");
await q("set test.uid = '" + A + "'");
console.log(`${n} uji selesai`);
