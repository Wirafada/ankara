-- Apply once in an isolated Supabase test project. All access through server handlers.
begin;
create table public.ankara_funds (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null check (reference ~ '^[A-Z0-9_-]{4,64}$'),
  region text not null check(region in ('DKI Jakarta','Jawa Barat','Kalimantan Tengah')),
  category smallint not null check(category between 0 and 4),
  amount bigint not null check(amount between 1 and 1000000000),
  occurred date not null check(occurred <= (now() at time zone 'Asia/Jakarta')::date),
  description text not null check(length(trim(description)) between 8 and 320),
  media text not null check(media in ('image/jpeg','video/mp4')),
  proof text not null check(length(proof) between 16 and 4194304),
  suggestion smallint check(suggestion between 0 and 2),
  author uuid not null,
  created_at timestamptz not null default now(),
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  reviewer uuid check(reviewer <> author),
  reason text,
  decided_at timestamptz,
  check ((status='pending' and reviewer is null and decided_at is null and reason is null)
    or (status<>'pending' and reviewer is not null and decided_at is not null
      and reason is not null and length(trim(reason)) between 5 and 300))
);
alter table public.ankara_funds enable row level security;
revoke all on public.ankara_funds from public, anon, authenticated, service_role;
grant select on public.ankara_funds to service_role;
grant insert(reference,region,category,amount,occurred,description,media,proof,suggestion,author)
  on public.ankara_funds to service_role;
create function public.ankara_review(entry uuid, actor uuid, decision text, explanation text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare r public.ankara_funds%rowtype;
begin
  if decision not in ('approved','rejected') then return false; end if;
  perform pg_advisory_xact_lock(813579);
  select * into r from public.ankara_funds where id=entry and status='pending' for update;
  if not found or actor is null or actor=r.author then return false; end if;
  if decision='approved' and r.category<>0 and r.amount > (
    select coalesce(sum(case when category=0 then amount else -amount end),0)
    from public.ankara_funds where status='approved' and region=r.region
  ) then return false; end if;
  update public.ankara_funds set status=decision,reviewer=actor,reason=explanation,decided_at=now()
    where id=entry;
  return true;
end $$;
revoke all on function public.ankara_review(uuid,uuid,text,text) from public, anon, authenticated;
grant execute on function public.ankara_review(uuid,uuid,text,text) to service_role;
commit;
