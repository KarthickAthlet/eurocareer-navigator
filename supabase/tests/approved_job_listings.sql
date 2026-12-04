begin;

insert into public.job_feed_boards (board_token, employer, enabled)
values ('browse-enabled', 'Enabled employer', true), ('browse-disabled', 'Disabled employer', false);

insert into public.job_feed_listings (board_token, source_id, title, original_url, last_seen_at, closed_at)
values
  ('browse-enabled', 'browse-enabled:1', 'Open', 'https://example.com/open', now(), null),
  ('browse-enabled', 'browse-enabled:2', 'Closed', 'https://example.com/closed', now(), now()),
  ('browse-disabled', 'browse-disabled:1', 'Disabled', 'https://example.com/disabled', now(), null);

set local role authenticated;
do $$
begin
  if (select array_agg(source_id) from public.approved_job_listings where board_token like 'browse-%')
       is distinct from array['browse-enabled:1'] then
    raise exception 'Job Explorer returned the wrong approved listings';
  end if;
  if (select count(source_id) from public.job_feed_listings where board_token like 'browse-%') <> 1 then
    raise exception 'Direct read exposed an unapproved listing';
  end if;
end
$$;

reset role;
do $$
begin
  if has_table_privilege('anon', 'public.approved_job_listings', 'SELECT')
    or has_column_privilege('authenticated', 'public.job_feed_boards', 'lease_token', 'SELECT')
    or has_table_privilege('authenticated', 'public.job_feed_listings', 'UPDATE') then
    raise exception 'Job Explorer reader privileges are too broad';
  end if;
end
$$;
rollback;
