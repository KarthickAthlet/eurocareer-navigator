alter table public.job_applications
  add column location text check (char_length(btrim(location)) between 1 and 120);
