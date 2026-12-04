create table public.candidate_profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  created_at timestamptz not null default now()
);

create table public.saved_jobs (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  source text not null check (btrim(source) <> ''),
  source_id text not null check (btrim(source_id) <> ''),
  created_at timestamptz not null default now(),
  primary key (user_id, source, source_id)
);

create table public.job_applications (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  role text not null check (char_length(btrim(role)) between 1 and 120),
  employer text not null check (char_length(btrim(employer)) between 1 and 120),
  status text not null default 'Saved'
    check (status in ('Saved', 'Applied', 'Interviewing', 'Offer', 'Closed')),
  listing_url text check (listing_url ~* '^https?://[^[:space:]]+$' and char_length(listing_url) <= 2048),
  next_action text check (char_length(next_action) <= 160),
  follow_up_date date,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.candidate_profiles enable row level security;
alter table public.saved_jobs enable row level security;
alter table public.job_applications enable row level security;

revoke all on public.candidate_profiles, public.saved_jobs, public.job_applications from public, anon, authenticated;
grant select, insert, update, delete on public.candidate_profiles, public.saved_jobs, public.job_applications to authenticated;

create policy candidate_profiles_owner on public.candidate_profiles
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy saved_jobs_owner on public.saved_jobs
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy job_applications_owner on public.job_applications
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
