create table public.job_feed_boards (
  board_token text primary key check (board_token ~ '^[a-z0-9][a-z0-9_-]{0,119}$'),
  employer text not null check (btrim(employer) <> ''),
  enabled boolean not null default false,
  next_run_at timestamptz not null default now(),
  lease_token uuid,
  lease_until timestamptz,
  check ((lease_token is null) = (lease_until is null)),
  failures integer not null default 0 check (failures between 0 and 10),
  last_checked_at timestamptz
);

create index job_feed_boards_due_idx on public.job_feed_boards (next_run_at, board_token) where enabled;

create table public.job_feed_listings (
  board_token text not null references public.job_feed_boards(board_token),
  source_id text not null check (btrim(source_id) <> ''),
  title text not null check (btrim(title) <> ''),
  location text,
  original_url text not null check (original_url ~ '^https://[^[:space:]]+$'),
  source_updated_at timestamptz,
  last_seen_at timestamptz not null,
  closed_at timestamptz,
  primary key (board_token, source_id),
  check (starts_with(source_id, board_token || ':'))
);

alter table public.job_feed_boards enable row level security;
alter table public.job_feed_listings enable row level security;
revoke all on public.job_feed_boards, public.job_feed_listings from public, anon, authenticated;
grant select, insert, update on public.job_feed_boards, public.job_feed_listings to service_role;

create function public.claim_job_feed_board()
returns table (board_token text, employer text, lease_token uuid)
language sql
security invoker
set search_path = ''
as $$
  with ready as (
    select b.board_token from public.job_feed_boards b
    where b.enabled and b.next_run_at <= now()
      and (b.lease_until is null or b.lease_until <= now())
    order by b.next_run_at, b.board_token
    limit 1
    for update skip locked
  )
  update public.job_feed_boards b
  set lease_token = gen_random_uuid(), lease_until = now() + interval '5 minutes'
  from ready where b.board_token = ready.board_token
  returning b.board_token, b.employer, b.lease_token;
$$;

create function public.complete_job_feed_board(
  p_board_token text, p_lease_token uuid, p_listings jsonb, p_complete boolean
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  checked_at timestamptz := now();
begin
  perform 1 from public.job_feed_boards b
  where b.board_token = p_board_token and b.lease_token = p_lease_token and b.lease_until > checked_at and b.enabled
  for update;
  if not found then return false; end if;
  if jsonb_typeof(p_listings) is distinct from 'array' or p_complete is null then
    raise exception 'Expected a listing array and a completeness flag';
  end if;

  insert into public.job_feed_listings (board_token, source_id, title, location, original_url, source_updated_at, last_seen_at)
  select p_board_token, j."sourceId", j.title, j.location, j."originalUrl", j."sourceUpdatedAt", checked_at
  from jsonb_to_recordset(p_listings) as j(
    "sourceId" text, title text, location text, "originalUrl" text, "sourceUpdatedAt" timestamptz
  )
  on conflict (board_token, source_id) do update set
    title = excluded.title, location = excluded.location, original_url = excluded.original_url,
    source_updated_at = excluded.source_updated_at, last_seen_at = excluded.last_seen_at, closed_at = null;

  if p_complete then
    update public.job_feed_listings l set closed_at = checked_at
    where l.board_token = p_board_token and l.closed_at is null
      and not exists (select 1 from jsonb_array_elements(p_listings) j where j->>'sourceId' = l.source_id);
  end if;

  update public.job_feed_boards set lease_token = null, lease_until = null, failures = 0,
    last_checked_at = checked_at, next_run_at = checked_at + interval '1 hour'
  where board_token = p_board_token;
  return true;
end;
$$;

create function public.retry_job_feed_board(p_board_token text, p_lease_token uuid)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  with requeued as (
    update public.job_feed_boards
    set lease_token = null, lease_until = null, failures = least(failures + 1, 10),
      next_run_at = now() + least(60 * (2 ^ failures), 3600) * interval '1 second'
    where board_token = p_board_token and lease_token = p_lease_token and lease_until > now() and enabled
    returning 1
  )
  select exists(select 1 from requeued);
$$;

revoke all on function public.claim_job_feed_board(),
  public.complete_job_feed_board(text, uuid, jsonb, boolean), public.retry_job_feed_board(text, uuid)
  from public, anon, authenticated;
grant execute on function public.claim_job_feed_board(),
  public.complete_job_feed_board(text, uuid, jsonb, boolean), public.retry_job_feed_board(text, uuid)
  to service_role;
