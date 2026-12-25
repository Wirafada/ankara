-- 015 · Pengerasan hasil uji 25 Des 2026: batas laju atomik, hak eksekusi fungsi, search_path,
-- status draf tulisan, penanda (bookmark) entri, dan kebijakan RLS yang memanggil auth.uid() sekali per kueri.

-- 1) Batas laju atomik. Satu UPSERT per panggilan, aman dari balapan antar instance serverless.
create table if not exists public.rate_limits (
  id text primary key,
  count integer not null default 1,
  reset_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.rate_limits enable row level security;

create or replace function public.ankara_hit(k text, max_hits int, window_s int)
returns table(allowed boolean, remaining int, reset_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare r public.rate_limits%rowtype;
begin
  if k is null or length(k) > 200 or max_hits < 1 or window_s < 1 then
    return query select false, 0, now(); return;
  end if;
  insert into public.rate_limits as t (id, count, reset_at, updated_at)
    values (k, 1, now() + make_interval(secs => window_s), now())
  on conflict (id) do update set
    count = case when t.reset_at <= now() then 1 else t.count + 1 end,
    reset_at = case when t.reset_at <= now() then now() + make_interval(secs => window_s) else t.reset_at end,
    updated_at = now()
  returning * into r;
  -- bersihkan sesekali (±1% panggilan) agar tabel tidak tumbuh
  if random() < 0.01 then delete from public.rate_limits where public.rate_limits.reset_at < now() - interval '1 day'; end if;
  return query select r.count <= max_hits, greatest(max_hits - r.count, 0), r.reset_at;
end $$;
revoke all on function public.ankara_hit(text, int, int) from public, anon, authenticated;
grant execute on function public.ankara_hit(text, int, int) to service_role;

-- 2) Fungsi SECURITY DEFINER yang hanya dipanggil server atau trigger tidak boleh dipanggil lewat /rest/v1/rpc.
do $$
declare f text;
begin
  foreach f in array array['public.count_ad_view(uuid)', 'public.count_post_view(uuid)', 'public.handle_new_user()', 'public.rls_auto_enable()'] loop
    if to_regprocedure(f) is not null then
      execute format('revoke all on function %s from public, anon, authenticated', f);
      execute format('grant execute on function %s to service_role', f);
    end if;
  end loop;
  if to_regprocedure('public.handle_new_user()') is not null then
    execute 'alter function public.handle_new_user() set search_path = public';
  end if;
  if to_regprocedure('public.update_updated_at()') is not null then
    execute 'alter function public.update_updated_at() set search_path = public';
  end if;
end $$;

-- 3) Draf tulisan: status 'draft' dipakai /api/tulisan/draft, tidak pernah terbaca publik.
alter table public.posts drop constraint if exists posts_status_check;
alter table public.posts add constraint posts_status_check
  check (status in ('draft', 'review', 'published', 'rejected', 'withdrawn'));

-- 4) Penanda entri disimpan di activity (kind 'bookmark', ref = id entri), satu per pengguna per entri.
alter table public.activity drop constraint if exists activity_kind_check;
alter table public.activity add constraint activity_kind_check
  check (kind in ('view', 'like', 'ask', 'contribution', 'bookmark'));
create unique index if not exists activity_bookmark_once on public.activity (user_id, ref) where kind = 'bookmark';

-- 5) RLS: auth.uid()/auth.role() dievaluasi sekali per kueri, bukan per baris (saran linter Supabase 0003).
do $$
declare p record; q text; c text; stmt text;
begin
  for p in select schemaname, tablename, policyname, qual, with_check from pg_policies
           where schemaname = 'public'
             and (coalesce(qual,'') ~ 'auth\.(uid|role|jwt)\(\)' or coalesce(with_check,'') ~ 'auth\.(uid|role|jwt)\(\)') loop
    q := regexp_replace(p.qual, '(?<!select )auth\.(uid|role|jwt)\(\)', '(select auth.\1())', 'gi');
    c := regexp_replace(p.with_check, '(?<!select )auth\.(uid|role|jwt)\(\)', '(select auth.\1())', 'gi');
    stmt := format('alter policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
    if q is not null then stmt := stmt || format(' using (%s)', q); end if;
    if c is not null then stmt := stmt || format(' with check (%s)', c); end if;
    execute stmt;
  end loop;
end $$;
