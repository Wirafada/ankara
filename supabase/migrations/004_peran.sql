-- 004 · Peran pengguna + tutup celah ubah peran sendiri
-- Peran: user (pembaca), contributor (editor), moderator, reviewer (pemeriksa dana), admin

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('user','contributor','moderator','reviewer','admin'));

-- Sebelumnya kebijakan "Users can update own profile" membolehkan pengguna mengubah kolom role miliknya.
-- Sekarang pengguna hanya boleh mengubah nama tampilan dan foto; peran hanya diubah admin lewat service role / dashboard.
revoke update on public.profiles from anon, authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;

-- Akun demo: Fikri = reviewer (pemeriksa dana)
update public.profiles set role = 'reviewer' where id = '83702829-1ddb-4a84-9fbc-1d99ac7ce6ad';
