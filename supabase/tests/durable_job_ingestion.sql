begin;

set local role service_role;
insert into public.job_feed_boards (board_token, employer, enabled)
values ('test-board', 'Fixture employer', true), ('unapproved', 'Disabled employer', false);

do $$
declare
  lease uuid;
  replacement uuid;
  listing jsonb := '[{"sourceId":"test-board:1","title":"Engineer","originalUrl":"https://example.com/job"}]';
begin
  select lease_token into strict lease from public.claim_job_feed_board();
  if exists (select 1 from public.claim_job_feed_board()) then raise exception 'Lease or enabled guard failed'; end if;
  if public.complete_job_feed_board('test-board', gen_random_uuid(), listing, true) then raise exception 'Unexpected lease accepted'; end if;
  if not public.complete_job_feed_board('test-board', lease, listing, true) then raise exception 'Snapshot rejected'; end if;
  if not exists (select 1 from public.job_feed_listings where source_id = 'test-board:1' and closed_at is null) then
    raise exception 'Listing not saved';
  end if;
  if exists (select 1 from public.claim_job_feed_board()) then raise exception 'Refresh cooldown ignored'; end if;

  update public.job_feed_boards set next_run_at = now() where board_token = 'test-board';
  select lease_token into strict lease from public.claim_job_feed_board();
  update public.job_feed_boards set lease_until = now() - interval '1 second' where board_token = 'test-board';
  select lease_token into strict replacement from public.claim_job_feed_board();
  if replacement = lease or public.complete_job_feed_board('test-board', lease, '[]', true) then
    raise exception 'Expired lease could change listings';
  end if;
  if not public.complete_job_feed_board('test-board', replacement, '[]', false) then raise exception 'Partial snapshot rejected'; end if;
  if exists (select 1 from public.job_feed_listings where closed_at is not null) then raise exception 'Partial snapshot expired a listing'; end if;

  update public.job_feed_boards set next_run_at = now() where board_token = 'test-board';
  select lease_token into strict lease from public.claim_job_feed_board();
  if not public.retry_job_feed_board('test-board', lease) then raise exception 'Retry rejected'; end if;
  if exists (select 1 from public.claim_job_feed_board()) then raise exception 'Retry backoff ignored'; end if;
  update public.job_feed_boards set next_run_at = now() where board_token = 'test-board';
  select lease_token into strict lease from public.claim_job_feed_board();
  if not public.complete_job_feed_board('test-board', lease, '[]', true) then raise exception 'Complete empty snapshot rejected'; end if;
  if not exists (select 1 from public.job_feed_listings where source_id = 'test-board:1' and closed_at is not null) then
    raise exception 'Missing listing was not closed';
  end if;
end
$$;

reset role;
do $$
begin
  if has_function_privilege('authenticated', 'public.claim_job_feed_board()', 'EXECUTE')
     or has_function_privilege('anon', 'public.claim_job_feed_board()', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.complete_job_feed_board(text,uuid,jsonb,boolean)', 'EXECUTE')
     or has_function_privilege('anon', 'public.complete_job_feed_board(text,uuid,jsonb,boolean)', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.retry_job_feed_board(text,uuid)', 'EXECUTE')
     or has_function_privilege('anon', 'public.retry_job_feed_board(text,uuid)', 'EXECUTE') then
    raise exception 'A public role can call ingestion functions';
  end if;
end
$$;

rollback;
