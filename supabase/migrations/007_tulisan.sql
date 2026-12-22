-- 007 · Ruang tulis: tulisan penulis (JSON ProseMirror), laporan pembaca, iklan UMKM mitra, verifikasi penulis.
-- Semua tulisan melewati gerbang persetujuan manusia: penulis hanya bisa mengirim (review); moderator/admin yang menerbitkan.

alter table public.profiles add column if not exists verified_writer boolean not null default false;

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 140),
  synopsis text check (synopsis is null or char_length(synopsis) <= 400),
  cover text,                                  -- data URL hasil perkecil atau https
  cover_alt text, cover_credit text,
  content jsonb not null,                      -- dokumen ProseMirror, divalidasi di server (src/lib/tulisan/schema.ts)
  font text not null default 'serif' check (font in ('serif','sans','mono','klasik')),
  aspect text check (aspect is null or aspect in ('cuaca','hutan','air','satwa','sosial','ekonomi')),
  region text,
  words int not null default 0,
  ads_mode text not null default 'platform' check (ads_mode in ('none','personal','donasi','platform')),
  donation_target text,
  ad_views int not null default 0,
  status text not null default 'review' check (status in ('review','published','rejected','withdrawn')),
  review_note text,
  reviewed_by uuid references auth.users(id),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_size check (pg_column_size(content) < 4000000)
);
create index if not exists posts_status_idx on public.posts (status, published_at desc);
create index if not exists posts_author_idx on public.posts (author_id, updated_at desc);

create table if not exists public.post_reports (
  id bigint generated always as identity primary key,
  post_id uuid references public.posts(id) on delete cascade,
  target text not null default 'moderator' check (target in ('moderator','pengembang')),
  reason text not null check (reason in ('hoaks','kebencian','plagiat','data-pribadi','iklan','teknis','lainnya')),
  note text check (note is null or char_length(note) <= 1000),
  reporter uuid references auth.users(id),
  reporter_hash text,                          -- hash IP harian untuk membatasi spam, bukan IP mentah
  status text not null default 'baru' check (status in ('baru','ditangani','ditolak')),
  created_at timestamptz not null default now()
);

create table if not exists public.ad_partners (
  id bigint generated always as identity primary key,
  name text not null, tagline text, url text check (url is null or url ~ '^https://'),
  image_url text check (image_url is null or image_url ~ '^https://'),
  region text, category text,
  consent boolean not null default false,      -- iklan hanya tampil bila ada perjanjian tertulis dengan UMKM
  active boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.posts enable row level security;
alter table public.post_reports enable row level security;
alter table public.ad_partners enable row level security;

-- Semua tulis lewat route handler dengan service role (validasi skema dokumen di server).
-- Publik hanya membaca tulisan terbit dan mitra iklan yang aktif & berizin.
drop policy if exists "posts: baca terbit" on public.posts;
create policy "posts: baca terbit" on public.posts for select using (status = 'published');
drop policy if exists "posts: penulis lihat miliknya" on public.posts;
create policy "posts: penulis lihat miliknya" on public.posts for select using (author_id = auth.uid());
drop policy if exists "ads: baca aktif" on public.ad_partners;
create policy "ads: baca aktif" on public.ad_partners for select using (active and consent);

grant select on public.posts, public.ad_partners to anon, authenticated;

create or replace function public.count_ad_view(p uuid) returns void
language sql security definer set search_path = public as $$
  update public.posts set ad_views = ad_views + 1 where id = p and status = 'published' and ads_mode <> 'none';
$$;
grant execute on function public.count_ad_view(uuid) to anon, authenticated;
