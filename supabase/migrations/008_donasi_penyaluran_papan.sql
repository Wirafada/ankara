-- 008 · Donasi (uang & buku), rekening/QRIS dengan aktivasi dua orang, penyaluran berfoto, log audit, papan peringkat.
-- Prinsip uang: semua akses lewat route handler (service role); setiap perubahan status lewat fungsi transaksi
-- dengan kunci advisory, pembuat ≠ pemeriksa untuk catatan manual/penyaluran/rekening, dan saldo tidak boleh negatif.

-- Peran baru: penyelenggara (mengunggah laporan penyaluran, tidak bisa memverifikasi uang).
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('user','contributor','moderator','reviewer','admin','organizer'));
alter table public.profiles add column if not exists leaderboard_name text not null default 'nama'
  check (leaderboard_name in ('nama','anonim','sembunyi'));
alter table public.posts add column if not exists views int not null default 0;

create table if not exists public.programs (
  slug text primary key check (slug ~ '^[a-z0-9-]{3,40}$'),
  title text not null, lead text, body text,
  kind text not null check (kind in ('dana','buku','campuran')),
  region text not null default 'Nasional',
  target_amount bigint check (target_amount is null or target_amount > 0),
  target_books int check (target_books is null or target_books > 0),
  status text not null default 'pratinjau' check (status in ('pratinjau','buka','tutup')),
  book_dropoff text,                        -- alamat/titik kumpul buku resmi (diisi admin)
  sort int not null default 0,
  updated_at timestamptz not null default now()
);
insert into public.programs (slug,title,lead,kind,region,sort) values
  ('gambut','Menjaga gambut dari api','Pemetaan titik rawan bersama warga dan pelatihan pelaporan dini.','dana','Kalimantan Tengah',1),
  ('udara','Membaca udara kota','Komunitas sekolah mencatat waktu pengamatan dan membandingkan dengan stasiun pemantau.','dana','DKI Jakarta',2),
  ('sungai','Menelusuri air dari hulu','Titik pengamatan di hulu dan hilir bersama warga.','dana','Jawa Barat',3),
  ('buku','Buku untuk Nusantara','Sumbangan buku dan dana pembelian buku untuk taman baca di daerah rawan bencana lingkungan.','campuran','Nasional',4)
on conflict (slug) do nothing;

create table if not exists public.payment_channels (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('bank','qris','mitra')),
  label text not null check (length(label) between 3 and 80),
  bank_name text, account_name text, account_number text check (account_number is null or account_number ~ '^[0-9 -]{6,30}$'),
  qris_image text check (qris_image is null or qris_image ~ '^data:image/(png|jpeg|webp);base64,'),
  partner_url text check (partner_url is null or partner_url ~ '^https://'),
  note text,
  status text not null default 'draf' check (status in ('draf','aktif','nonaktif')),
  created_by uuid not null, activated_by uuid, activated_at timestamptz,
  created_at timestamptz not null default now(),
  check (activated_by is null or activated_by <> created_by),
  check (status <> 'aktif' or activated_by is not null),
  check ((kind='bank' and bank_name is not null and account_name is not null and account_number is not null)
      or (kind='qris' and qris_image is not null and account_name is not null)
      or (kind='mitra' and partner_url is not null))
);

create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  code text unique not null check (code ~ '^AK-[A-Z0-9]{6}$'),
  access_hash text not null,                -- sha256 token akses status (token asli hanya dipegang donatur)
  program text not null references public.programs(slug),
  kind text not null check (kind in ('dana','buku')),
  amount bigint check (amount is null or amount between 10000 and 100000000),
  unique_add int not null default 0 check (unique_add between 0 and 999),
  books int check (books is null or books between 1 and 1000),
  book_note text check (book_note is null or length(book_note) <= 300),
  channel uuid references public.payment_channels(id),
  method text not null check (method in ('bank','qris','mitra','tunai','barang')),
  source text not null check (source in ('online','manual')),
  donor_name text check (donor_name is null or length(donor_name) <= 80),
  donor_contact text check (donor_contact is null or length(donor_contact) <= 120),
  show_name boolean not null default false,
  message text check (message is null or length(message) <= 280),
  user_id uuid references auth.users(id),
  proof text check (proof is null or length(proof) <= 2100000),
  status text not null check (status in ('menunggu_bayar','menunggu_verifikasi','terverifikasi','ditolak','kedaluwarsa','dibatalkan')),
  received_amount bigint check (received_amount is null or received_amount > 0),
  received_books int check (received_books is null or received_books >= 0),
  created_by uuid,                          -- staf pencatat (donasi manual)
  verified_by uuid, verified_at timestamptz, reason text,
  idempotency uuid unique not null,
  ip_hash text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((kind='dana' and amount is not null and books is null) or (kind='buku' and books is not null and amount is null)),
  check (status <> 'terverifikasi' or (verified_by is not null and verified_at is not null and (received_amount is not null or received_books is not null))),
  check (source <> 'manual' or (created_by is not null and (verified_by is null or verified_by <> created_by)))
);
create index if not exists donations_status_idx on public.donations (status, created_at desc);
create index if not exists donations_program_idx on public.donations (program, status);
create index if not exists donations_user_idx on public.donations (user_id) where user_id is not null;

create table if not exists public.distributions (
  id uuid primary key default gen_random_uuid(),
  program text not null references public.programs(slug),
  title text not null check (length(title) between 5 and 140),
  occurred date not null check (occurred <= (now() at time zone 'Asia/Jakarta')::date),
  amount bigint not null default 0 check (amount >= 0 and amount <= 1000000000),
  books int not null default 0 check (books >= 0 and books <= 100000),
  recipient text not null check (length(recipient) between 3 and 140),   -- lembaga/komunitas, bukan individu
  location text not null check (length(location) between 3 and 140),    -- desa/kecamatan, bukan alamat rumah
  description text not null check (length(description) between 20 and 2000),
  photos jsonb not null default '[]' check (jsonb_typeof(photos)='array' and jsonb_array_length(photos) between 1 and 8 and octet_length(photos::text) < 4500000),
  status text not null default 'menunggu' check (status in ('menunggu','disetujui','ditolak')),
  created_by uuid not null, reviewed_by uuid, reason text, decided_at timestamptz,
  created_at timestamptz not null default now(),
  check (amount > 0 or books > 0),
  check (reviewed_by is null or reviewed_by <> created_by)
);
create index if not exists distributions_program_idx on public.distributions (program, status, occurred desc);

create table if not exists public.audit_donasi (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid, action text not null, entity text not null, entity_id text not null, detail jsonb not null default '{}'
);
create index if not exists audit_entity_idx on public.audit_donasi (entity, entity_id, at desc);

alter table public.programs enable row level security;
alter table public.payment_channels enable row level security;
alter table public.donations enable row level security;
alter table public.distributions enable row level security;
alter table public.audit_donasi enable row level security;
revoke all on public.payment_channels, public.donations, public.distributions, public.audit_donasi from anon, authenticated;
drop policy if exists "programs: baca" on public.programs;
create policy "programs: baca" on public.programs for select using (true);
grant select on public.programs to anon, authenticated;

-- ── Fungsi transaksi ───────────────────────────────────────────────────────────

-- Verifikasi / tolak donasi. Donasi manual wajib diverifikasi staf lain. Nominal diterima dicatat apa adanya.
create or replace function public.ankara_donation_decide(d uuid, actor uuid, decision text, got_amount bigint, got_books int, why text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare r public.donations%rowtype;
begin
  if decision not in ('terverifikasi','ditolak') or actor is null then return false; end if;
  perform pg_advisory_xact_lock(813580);
  select * into r from public.donations where id = d for update;
  if not found or r.status not in ('menunggu_bayar','menunggu_verifikasi') then return false; end if;
  if r.source = 'manual' and r.created_by = actor then return false; end if;
  if r.user_id is not null and r.user_id = actor then return false; end if;
  if decision = 'ditolak' and (why is null or length(trim(why)) < 5) then return false; end if;
  if decision = 'terverifikasi' then
    if r.kind = 'dana' and (got_amount is null or got_amount <= 0) then return false; end if;
    if r.kind = 'buku' and (got_books is null or got_books < 0) then return false; end if;
  end if;
  update public.donations set status = decision, verified_by = actor, verified_at = now(), reason = why, updated_at = now(),
    received_amount = case when decision='terverifikasi' and r.kind='dana' then got_amount else null end,
    received_books = case when decision='terverifikasi' and r.kind='buku' then got_books else null end
  where id = d;
  insert into public.audit_donasi(actor, action, entity, entity_id, detail)
    values (actor, decision, 'donation', d::text, jsonb_build_object('code', r.code, 'expected', r.amount + r.unique_add, 'received', got_amount, 'books', got_books, 'reason', why));
  return true;
end $$;

-- Aktivasi rekening/QRIS: hanya staf yang BUKAN pembuat (mencegah rekening diganti diam-diam).
create or replace function public.ankara_channel_activate(c uuid, actor uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare r public.payment_channels%rowtype;
begin
  select * into r from public.payment_channels where id = c for update;
  if not found or r.status <> 'draf' or actor is null or actor = r.created_by then return false; end if;
  update public.payment_channels set status='aktif', activated_by=actor, activated_at=now() where id = c;
  insert into public.audit_donasi(actor, action, entity, entity_id, detail) values (actor, 'aktifkan', 'channel', c::text, jsonb_build_object('label', r.label, 'kind', r.kind));
  return true;
end $$;

-- Setujui penyaluran: pemeriksa ≠ pengunggah, tidak boleh melebihi saldo program (uang & buku).
create or replace function public.ankara_distribution_review(x uuid, actor uuid, decision text, why text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare r public.distributions%rowtype; money_left bigint; books_left bigint;
begin
  if decision not in ('disetujui','ditolak') or actor is null or why is null or length(trim(why)) < 5 then return false; end if;
  perform pg_advisory_xact_lock(813581);
  select * into r from public.distributions where id = x and status = 'menunggu' for update;
  if not found or r.created_by = actor then return false; end if;
  if decision = 'disetujui' then
    select coalesce(sum(received_amount),0), coalesce(sum(received_books),0) into money_left, books_left
      from public.donations where program = r.program and status = 'terverifikasi';
    select money_left - coalesce(sum(amount),0), books_left - coalesce(sum(books),0) into money_left, books_left
      from public.distributions where program = r.program and status = 'disetujui';
    if r.amount > money_left or r.books > books_left then return false; end if;
  end if;
  update public.distributions set status=decision, reviewed_by=actor, reason=why, decided_at=now() where id = x;
  insert into public.audit_donasi(actor, action, entity, entity_id, detail) values (actor, decision, 'distribution', x::text, jsonb_build_object('amount', r.amount, 'books', r.books, 'reason', why));
  return true;
end $$;

-- Hitung satu kali baca tulisan (dipanggil server, dibatasi per sesi di klien).
create or replace function public.count_post_view(p uuid) returns void
language sql security definer set search_path = public as $$
  update public.posts set views = views + 1 where id = p and status = 'published';
$$;
grant execute on function public.count_post_view(uuid) to anon, authenticated;

-- ── Papan peringkat ────────────────────────────────────────────────────────────
-- Satu fungsi untuk semua papan. Skor mentah per pengguna; papan "keseluruhan" menggabungkan
-- peringkat persentil tiap papan (bobot di bawah) supaya satu jenis kontribusi (mis. uang) tidak mendominasi.
create or replace function public.ankara_board(board text, since timestamptz)
returns table(user_id uuid, score numeric, parts jsonb)
language sql security definer set search_path = public stable as $$
  with
  dana as (select d.user_id, sum(d.received_amount)::numeric s from donations d
           where d.status='terverifikasi' and d.kind='dana' and d.user_id is not null and d.show_name and d.verified_at >= since group by 1),
  buku as (select d.user_id, sum(d.received_books)::numeric s from donations d
           where d.status='terverifikasi' and d.kind='buku' and d.user_id is not null and d.show_name and d.verified_at >= since group by 1),
  tulis as (select p.author_id user_id, (count(*) * 50 + sum(p.views))::numeric s from posts p
           where p.status='published' and p.published_at >= since group by 1),
  iklan as (select p.author_id user_id, sum(p.ad_views)::numeric s from posts p
           where p.status='published' and p.ads_mode <> 'none' and p.published_at >= since group by 1),
  -- Baca: bacaan berbeda per hari, maksimal 30 per hari (mencegah klik berulang).
  baca as (select a.user_id, sum(least(n, 30))::numeric s from (
             select user_id, date_trunc('day', created_at at time zone 'Asia/Jakarta') d, count(distinct ref) n
             from activity where kind='view' and created_at >= since group by 1,2) a group by 1),
  -- Kontribusi: maksimal 10 per hari.
  kontribusi as (select a.user_id, sum(least(n, 10))::numeric s from (
             select user_id, date_trunc('day', created_at at time zone 'Asia/Jakarta') d, count(distinct ref) n
             from activity where kind='contribution' and created_at >= since group by 1,2) a group by 1),
  semua as (
    select 'dana' k, user_id, s from dana union all select 'buku', user_id, s from buku
    union all select 'tulis', user_id, s from tulis union all select 'iklan', user_id, s from iklan
    union all select 'baca', user_id, s from baca union all select 'kontribusi', user_id, s from kontribusi),
  pct as (select k, user_id, s, percent_rank() over (partition by k order by s) pr, count(*) over (partition by k) n from semua where s > 0),
  bobot(k, w) as (select 'dana', 0.20 union all select 'buku', 0.15 union all select 'tulis', 0.20
                  union all select 'iklan', 0.10 union all select 'baca', 0.15 union all select 'kontribusi', 0.20),
  gabung as (select p.user_id, round(sum(b.w * (case when p.n = 1 then 1 else p.pr::numeric end) * 1000), 1) score,
                    jsonb_object_agg(p.k, p.s) parts
             from pct p join bobot b using (k) group by p.user_id)
  select user_id, score, parts from gabung where board = 'keseluruhan'
  union all select user_id, s, jsonb_build_object(board, s) from semua where k = board and s > 0
  order by 2 desc limit 50;
$$;
revoke all on function public.ankara_board(text, timestamptz) from public, anon, authenticated;
grant execute on function public.ankara_board(text, timestamptz) to service_role;

revoke all on function public.ankara_donation_decide(uuid,uuid,text,bigint,int,text) from public, anon, authenticated;
revoke all on function public.ankara_channel_activate(uuid,uuid) from public, anon, authenticated;
revoke all on function public.ankara_distribution_review(uuid,uuid,text,text) from public, anon, authenticated;
grant execute on function public.ankara_donation_decide(uuid,uuid,text,bigint,int,text) to service_role;
grant execute on function public.ankara_channel_activate(uuid,uuid) to service_role;
grant execute on function public.ankara_distribution_review(uuid,uuid,text,text) to service_role;
