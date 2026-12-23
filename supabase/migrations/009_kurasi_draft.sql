create table if not exists public.ankara_current (
  region text primary key check (region in ('Kalimantan Tengah', 'Jawa Barat', 'DKI Jakarta')),
  version integer not null check (version > 0),
  author uuid not null references auth.users(id),
  note text not null check (length(trim(note)) between 5 and 280),
  report jsonb not null,
  status text not null check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.ankara_log (
  id bigint generated always as identity primary key,
  region text not null references public.ankara_current(region),
  version integer not null,
  actor uuid not null references auth.users(id),
  note text not null,
  report jsonb not null,
  status text not null,
  reason text,
  created_at timestamptz not null default now(),
  unique (region, version, status)
);

create index if not exists ankara_log_region_idx on public.ankara_log (region, created_at desc);
create index if not exists ankara_log_version_idx on public.ankara_log (version);

alter table public.ankara_current enable row level security;
alter table public.ankara_log enable row level security;

revoke all on public.ankara_current, public.ankara_log from public, anon, authenticated;
grant select on public.ankara_current, public.ankara_log to service_role;

create or replace function public.ankara_decide(
  area text,
  expected integer,
  actor_id uuid,
  action_name text,
  memo text,
  payload jsonb
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.ankara_current%rowtype;
begin
  if actor_id is null or expected is null or memo is null or length(trim(memo)) not between 5 and 280 then
    return false;
  end if;

  perform pg_advisory_xact_lock(813582);

  select * into r from public.ankara_current where region = area for update;

  if coalesce(r.version, 0) <> expected then
    return false;
  end if;

  if action_name = 'submit' then
    if payload->>'status' is distinct from 'ok' or payload->>'period' is distinct from '2024'
       or payload->>'region' is distinct from area or jsonb_typeof(payload->'comparison') is distinct from 'object'
       or jsonb_array_length(payload->'rows') is distinct from 5 then
      return false;
    end if;

    insert into public.ankara_current (region, version, author, note, report, status)
    values (area, expected + 1, actor_id, trim(memo), payload, 'pending')
    on conflict (region) do update
    set version = excluded.version,
        author = excluded.author,
        note = excluded.note,
        report = excluded.report,
        status = 'pending',
        created_at = now()
    returning * into r;

  elsif action_name in ('approved', 'rejected') and r.status = 'pending' and r.author <> actor_id then
    update public.ankara_current
    set status = action_name, created_at = now()
    where region = area
    returning * into r;

  else
    return false;
  end if;

  insert into public.ankara_log (region, version, actor, note, report, status, reason)
  values (
    area,
    r.version,
    actor_id,
    r.note,
    r.report,
    r.status,
    case when r.status <> 'pending' then trim(memo) end
  );

  return true;
end;
$$;

revoke all on function public.ankara_decide(text, integer, uuid, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.ankara_decide(text, integer, uuid, text, text, jsonb) to service_role;