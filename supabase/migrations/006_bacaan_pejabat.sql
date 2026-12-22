-- 006 · Ruang baca (artikel, jurnal, tulisan penulis) + pemangku kebijakan berjenjang.
-- Publik hanya membaca baris berstatus published; tulis/ubah hanya admin & moderator (profiles.role).

create table if not exists public.articles (
  id bigint generated always as identity primary key,
  kind text not null default 'katalog' check (kind in ('luar','katalog','penulis')),
  type text,                                  -- Berita, Jurnal, Laporan, Opini, Data
  title text not null check (char_length(title) between 5 and 300),
  url text not null check (url ~ '^https?://'),
  summary text,                               -- ringkasan/alasan label, bukan salinan isi artikel
  region text not null default 'indonesia',   -- slug provinsi, 'prov/kab', atau 'indonesia'
  aspect text not null default 'sosial' check (aspect in ('cuaca','hutan','air','satwa','sosial','ekonomi')),
  label text not null default 'C' check (label in ('A','B','C','D')),
  image_url text check (image_url is null or image_url ~ '^https://'),
  image_credit text,                          -- wajib diisi bila image_url ada (lihat kebijakan aset)
  discussion_url text check (discussion_url is null or discussion_url ~ '^https://'),  -- mis. thread Reddit asal
  author text,
  published_at timestamptz default now(),
  status text not null default 'draft' check (status in ('draft','published','rejected')),
  created_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  constraint image_needs_credit check (image_url is null or coalesce(image_credit,'') <> '')
);
create unique index if not exists articles_url_key on public.articles (url);
create index if not exists articles_region_idx on public.articles (region, aspect);

create table if not exists public.officials (
  id text primary key,                        -- sama dengan id di src/app/atlas/gov.ts, mis. gubernur-jawa-barat
  level text not null check (level in ('nasional','provinsi','kabkota','desa')),
  region text not null,
  role text not null,
  name text,
  period text,
  background text,
  photo_url text check (photo_url is null or photo_url ~ '^https://'),
  photo_credit text,
  parent text references public.officials(id),
  sources jsonb not null default '[]',        -- [{t, u}]
  policies jsonb not null default '[]',       -- [{title, year, note, src:{t,u}}]
  verified boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.articles enable row level security;
alter table public.officials enable row level security;

drop policy if exists "articles: baca publik" on public.articles;
create policy "articles: baca publik" on public.articles for select using (status = 'published');
drop policy if exists "articles: staf kelola" on public.articles;
create policy "articles: staf kelola" on public.articles for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','moderator')))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','moderator')));

drop policy if exists "officials: baca publik" on public.officials;
create policy "officials: baca publik" on public.officials for select using (verified);
drop policy if exists "officials: staf kelola" on public.officials;
create policy "officials: staf kelola" on public.officials for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','moderator')))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','moderator')));

grant select on public.articles, public.officials to anon, authenticated;
grant insert, update, delete on public.articles, public.officials to authenticated;
