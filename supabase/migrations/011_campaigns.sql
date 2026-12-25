create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 10 and 140),
  description text not null check (length(description) between 20 and 1000),
  region_id text not null references regions(id),
  entry_id uuid not null references entries(id),
  target_amount bigint check (target_amount is null or target_amount > 0),
  current_amount bigint not null default 0 check (current_amount >= 0),
  status text not null default 'active' check (status in ('draft', 'active', 'completed', 'cancelled')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Postgres tidak mengizinkan subquery di CHECK, jadi syarat "entri harus terverifikasi A/B" dijaga trigger.
create or replace function public.campaign_entry_guard() returns trigger
language plpgsql set search_path = public as $$
begin
  if not exists (select 1 from entries e where e.id = new.entry_id and e.status = 'approved' and e.credibility in ('A','B')) then
    raise exception 'Kampanye hanya untuk entri terverifikasi berlabel A/B' using errcode = '23514';
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists campaign_entry_guard on public.campaigns;
create trigger campaign_entry_guard before insert or update of entry_id on public.campaigns
  for each row execute function public.campaign_entry_guard();
revoke all on function public.campaign_entry_guard() from public, anon, authenticated;

create index if not exists campaigns_region_idx on campaigns(region_id, status);
create index if not exists campaigns_entry_idx on campaigns(entry_id);
create index if not exists campaigns_status_idx on campaigns(status, created_at desc);

alter table campaigns enable row level security;

drop policy if exists "campaigns_read_active" on campaigns;
create policy "campaigns_read_active" on campaigns
  for select using (status in ('active', 'completed'));

drop policy if exists "campaigns_manage" on campaigns;
create policy "campaigns_manage" on campaigns
  for all using (
    exists (
      select 1 from profiles
      where profiles.id = (select auth.uid())
      and profiles.role in ('moderator', 'admin')
    )
  );