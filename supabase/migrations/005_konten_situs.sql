-- 005 · Konten kaki halaman yang dikelola admin: platform (Tersedia di), media sosial (Ikuti ANKARA), testimoni (Kata mereka).
create table if not exists public.site_content (
  id bigserial primary key,
  kind text not null check (kind in ('platform','social','testimonial')),
  title text not null check (char_length(title) between 1 and 120),
  subtitle text check (char_length(subtitle) <= 400),
  url text check (url is null or url ~ '^https://'),
  icon text check (char_length(icon) <= 30),
  sort int not null default 0,
  visible boolean not null default true,
  -- Testimoni hanya tampil bila orangnya sudah memberi izin tertulis.
  consent boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;
drop policy if exists "site_content baca publik" on public.site_content;
create policy "site_content baca publik" on public.site_content for select
  using (visible and (kind <> 'testimonial' or consent));
drop policy if exists "site_content admin baca semua" on public.site_content;
create policy "site_content admin baca semua" on public.site_content for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
drop policy if exists "site_content admin tulis" on public.site_content;
create policy "site_content admin tulis" on public.site_content for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;
grant usage, select on sequence public.site_content_id_seq to authenticated;
insert into public.site_content (kind, title, subtitle, url, icon, sort) values
  ('platform','Web','ankara-nusantara.vercel.app','https://ankara-nusantara.vercel.app','web',1),
  ('platform','Pasang aplikasi','PWA, tanpa toko aplikasi',null,'pwa',2),
  ('platform','Android','segera',null,'android',3),
  ('platform','iOS','segera',null,'ios',4),
  ('social','GitHub','Wirafada/ankara','https://github.com/Wirafada/ankara','github',1)
on conflict do nothing;
select kind, title from public.site_content order by kind, sort;
