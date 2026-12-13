-- Run as postgres on a local Supabase database with the migrations installed.
begin;

insert into auth.users (id)
values ('c35ab001-0000-4000-8000-000000000001'), ('c35ab001-0000-4000-8000-000000000002');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'c35ab001-0000-4000-8000-000000000001', true);
insert into public.workspace_snapshots (backup)
values ('{"kind":"EuroCareer browser workspace","version":2,"entries":{},"descriptions":{}}');

select set_config('request.jwt.claim.sub', 'c35ab001-0000-4000-8000-000000000002', true);
do $$
declare
  affected integer;
  other_user uuid := 'c35ab001-0000-4000-8000-000000000001';
begin
  select count(*) into affected from public.workspace_snapshots;
  if affected <> 0 then raise exception 'Another user''s workspace snapshot is visible'; end if;

  update public.workspace_snapshots set backup = backup where user_id = other_user;
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'Cross-user snapshot update allowed'; end if;

  begin
    insert into public.workspace_snapshots (user_id, backup)
    values (other_user, '{"kind":"EuroCareer browser workspace","version":2,"entries":{}}');
    raise exception 'Cross-user snapshot insert allowed';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.workspace_snapshots (backup) values ('{"kind":"something else"}');
    raise exception 'A snapshot without the workspace kind was accepted';
  exception when check_violation then null;
  end;
end;
$$;

set local role anon;
do $$
begin
  perform 1 from public.workspace_snapshots;
  raise exception 'Anonymous users can read workspace snapshots';
exception when insufficient_privilege then null;
end;
$$;

rollback;
