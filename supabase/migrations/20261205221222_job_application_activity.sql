alter table public.job_applications
  add column activity jsonb not null default '[]'::jsonb
    check (jsonb_typeof(activity) = 'array' and jsonb_array_length(activity) <= 200),
  add column last_reply_at timestamptz;

create function public.record_job_application_activity()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  event jsonb;
begin
  if new.status is distinct from old.status then
    event := jsonb_build_object('kind', 'status', 'status', new.status, 'at', statement_timestamp());
  elsif new.last_reply_at is distinct from old.last_reply_at and new.last_reply_at is not null then
    event := jsonb_build_object('kind', 'reply', 'at', new.last_reply_at);
  end if;
  if event is not null then
    new.activity := (case when jsonb_array_length(old.activity) = 200 then old.activity - 0 else old.activity end)
      || jsonb_build_array(event);
  end if;
  return new;
end;
$$;

revoke all on function public.record_job_application_activity() from public, anon, authenticated;
create trigger record_job_application_activity
before update of status, last_reply_at on public.job_applications
for each row execute function public.record_job_application_activity();
