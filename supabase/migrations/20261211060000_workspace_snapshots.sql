create table public.workspace_snapshots (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  backup jsonb not null check (
    jsonb_typeof(backup) = 'object'
    and backup ->> 'kind' = 'EuroCareer browser workspace'
    and pg_column_size(backup) <= 10485760
  ),
  updated_at timestamptz not null default now()
);

alter table public.workspace_snapshots enable row level security;

revoke all on public.workspace_snapshots from public, anon, authenticated;
grant select, insert, update, delete on public.workspace_snapshots to authenticated;

create policy workspace_snapshots_owner on public.workspace_snapshots
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
