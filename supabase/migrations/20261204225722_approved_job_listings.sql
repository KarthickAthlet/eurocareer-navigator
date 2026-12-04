grant select (board_token, employer, enabled) on public.job_feed_boards to authenticated;
grant select (board_token, source_id, title, location, original_url, last_seen_at, closed_at)
  on public.job_feed_listings to authenticated;

create policy job_feed_boards_enabled_reader on public.job_feed_boards
  for select to authenticated using (enabled);

create policy job_feed_listings_active_reader on public.job_feed_listings
  for select to authenticated
  using (
    closed_at is null and exists (
      select 1 from public.job_feed_boards b
      where b.board_token = job_feed_listings.board_token and b.enabled
    )
  );

create view public.approved_job_listings with (security_invoker = true) as
select l.board_token, l.source_id, l.title, b.employer, l.location, l.original_url, l.last_seen_at
from public.job_feed_listings l
join public.job_feed_boards b using (board_token)
where b.enabled and l.closed_at is null;

revoke all on public.approved_job_listings from public, anon, authenticated;
grant select on public.approved_job_listings to authenticated;
