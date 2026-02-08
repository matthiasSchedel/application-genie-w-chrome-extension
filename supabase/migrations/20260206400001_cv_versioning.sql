-- Add version column to generated_cvs for CV regeneration versioning.
-- Multiple CVs per job_record_id are already supported; this adds an explicit
-- monotonic version number so the UI can display "Version 1", "Version 2", etc.

ALTER TABLE public.generated_cvs
  ADD COLUMN version integer NOT NULL DEFAULT 1;
