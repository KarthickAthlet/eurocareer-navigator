-- Run as postgres on a local Supabase database with the migration installed.
begin;

insert into auth.users (id)
values ('b25ab001-0000-4000-8000-000000000001'), ('b25ab001-0000-4000-8000-000000000002');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'b25ab001-0000-4000-8000-000000000001', true);
insert into public.candidate_profiles (details) values ('{"name":"First"}');
insert into public.saved_jobs (source, source_id) values ('test', 'shared-listing');
insert into public.job_applications (id, role, employer)
values ('b25ab002-0000-4000-8000-000000000001', 'Frontend Engineer', 'First employer');

select set_config('request.jwt.claim.sub', 'b25ab001-0000-4000-8000-000000000002', true);
insert into public.candidate_profiles (details) values ('{"name":"Second"}');
insert into public.saved_jobs (source, source_id) values ('test', 'shared-listing');
insert into public.job_applications (id, role, employer)
values ('b25ab002-0000-4000-8000-000000000001', 'UI Engineer', 'Second employer');

do $$
declare
  relation text;
  affected integer;
  other_user uuid := 'b25ab001-0000-4000-8000-000000000001';
begin
  foreach relation in array array['candidate_profiles', 'saved_jobs', 'job_applications'] loop
    execute format('select count(*) from public.%I', relation) into affected;
    if affected <> 1 then raise exception 'Expected exactly one visible owner row in %', relation; end if;

    execute format('update public.%I set user_id = user_id where user_id = $1', relation) using other_user;
    get diagnostics affected = row_count;
    if affected <> 0 then raise exception 'Cross-user update allowed in %', relation; end if;

    execute format('delete from public.%I where user_id = $1', relation) using other_user;
    get diagnostics affected = row_count;
    if affected <> 0 then raise exception 'Cross-user delete allowed in %', relation; end if;

    begin
      execute format('update public.%I set user_id = $1', relation) using other_user;
      raise exception 'Ownership transfer allowed in %', relation;
    exception when insufficient_privilege then null;
    end;
  end loop;

  begin
    insert into public.candidate_profiles (user_id) values (other_user);
    raise exception 'Cross-user profile insert allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.saved_jobs (user_id, source, source_id) values (other_user, 'test', 'another-listing');
    raise exception 'Cross-user saved job insert allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.job_applications (user_id, role, employer) values (other_user, 'Engineer', 'Third employer');
    raise exception 'Cross-user application insert allowed';
  exception when insufficient_privilege then null;
  end;

  update public.job_applications set status = 'Interviewing';
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'Owner update did not update their application'; end if;
end
$$;

set local role anon;
do $$
declare
  relation text;
begin
  foreach relation in array array['candidate_profiles', 'saved_jobs', 'job_applications'] loop
    begin
      execute format('select count(*) from public.%I', relation);
      raise exception 'Anonymous SELECT allowed in %', relation;
    exception when insufficient_privilege then null;
    end;
  end loop;
end
$$;

rollback;
