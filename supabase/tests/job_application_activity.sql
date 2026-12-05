begin;
insert into auth.users (id) values ('b25ab001-0000-4000-8000-000000000081'), ('b25ab001-0000-4000-8000-000000000082');
set local role authenticated;
select set_config('request.jwt.claim.sub', 'b25ab001-0000-4000-8000-000000000081', true);
insert into public.job_applications (role, employer) values ('Engineer','Fixture');
update public.job_applications set status='Applied';
update public.job_applications set status='Applied';
update public.job_applications set last_reply_at='2026-12-06T10:00:00Z';
do $$
begin
  if not exists (select 1 from public.job_applications where jsonb_array_length(activity)=2
    and activity->0->>'status'='Applied' and activity->1->>'kind'='reply') then
    raise exception 'Activity history incorrect';
  end if;
end $$;
select set_config('request.jwt.claim.sub', 'b25ab001-0000-4000-8000-000000000082', true);
do $$
begin
  if exists (select 1 from public.job_applications) then raise exception 'Owner boundary failed'; end if;
end $$;

rollback;
