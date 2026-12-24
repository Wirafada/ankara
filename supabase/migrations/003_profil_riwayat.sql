-- 003 · Foto profil + riwayat profil (dilihat, disukai, Tanya ANKARA, kontribusi)
-- Semua data riwayat hanya bisa dibaca/dihapus oleh pemiliknya (RLS).

alter table public.profiles add column if not exists avatar_url text
  check (avatar_url is null or length(avatar_url) <= 500);

create table if not exists public.activity (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('view','like','ask','contribution')),
  ref text not null check (length(ref) between 1 and 200),
  title text not null check (length(title) between 1 and 300),
  url text check (url is null or (length(url) <= 500 and url like '/%')),
  meta jsonb not null default '{}'::jsonb check (octet_length(meta::text) <= 4000),
  created_at timestamptz not null default now()
);
create index if not exists activity_user_kind on public.activity (user_id, kind, created_at desc);
create unique index if not exists activity_like_once on public.activity (user_id, ref) where kind = 'like';

alter table public.activity enable row level security;
drop policy if exists "activity read own" on public.activity;
drop policy if exists "activity add own" on public.activity;
drop policy if exists "activity delete own" on public.activity;
create policy "activity read own" on public.activity for select to authenticated using (user_id = auth.uid());
create policy "activity add own" on public.activity for insert to authenticated with check (user_id = auth.uid());
create policy "activity delete own" on public.activity for delete to authenticated using (user_id = auth.uid());
revoke all on public.activity from anon;
grant select, insert, delete on public.activity to authenticated;

-- Foto profil: bucket publik (hanya baca), tiap pengguna hanya menulis ke foldernya sendiri: <uid>/avatar.jpg
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 1048576, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 1048576, allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "avatar read" on storage.objects;
drop policy if exists "avatar upload own" on storage.objects;
drop policy if exists "avatar update own" on storage.objects;
drop policy if exists "avatar delete own" on storage.objects;
create policy "avatar read" on storage.objects for select using (bucket_id = 'avatars');
create policy "avatar upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar update own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('citizen-reports', 'citizen-reports', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "citizen_reports_read" on storage.objects;
drop policy if exists "citizen_reports_upload" on storage.objects;
drop policy if exists "citizen_reports_update" on storage.objects;
drop policy if exists "citizen_reports_delete" on storage.objects;
create policy "citizen_reports_read" on storage.objects for select using (bucket_id = 'citizen-reports');
create policy "citizen_reports_upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'citizen-reports' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "citizen_reports_update" on storage.objects for update to authenticated
  using (bucket_id = 'citizen-reports' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'citizen-reports' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "citizen_reports_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'citizen-reports' and (storage.foldername(name))[1] = auth.uid()::text);
