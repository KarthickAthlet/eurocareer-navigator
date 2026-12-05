alter table public.job_applications
  add column resume_version text check (char_length(resume_version) <= 120),
  add column application_answers text check (char_length(application_answers) <= 8000);
