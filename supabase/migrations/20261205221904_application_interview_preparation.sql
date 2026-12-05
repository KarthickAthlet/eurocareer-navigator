alter table public.job_applications
  add column interview_date date,
  add column interview_notes text check (char_length(interview_notes) <= 4000);
