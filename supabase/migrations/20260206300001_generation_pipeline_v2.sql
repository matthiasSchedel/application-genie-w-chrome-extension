-- ============================================================
-- Part 6: generation_runs table for pipeline versioning & audit
-- ============================================================

create table if not exists public.generation_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_record_id uuid not null references public.job_records(id) on delete cascade,
  generated_cv_id uuid references public.generated_cvs(id) on delete set null,
  pipeline_version text not null default 'v2',
  inputs_json jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_generation_runs_user_id on public.generation_runs(user_id);
create index if not exists idx_generation_runs_job_record_id on public.generation_runs(job_record_id);

-- RLS
alter table public.generation_runs enable row level security;

create policy "Users can read own generation runs"
  on public.generation_runs for select
  using (auth.uid() = user_id);

create policy "Users can insert own generation runs"
  on public.generation_runs for insert
  with check (auth.uid() = user_id);

create policy "Users can update own generation runs"
  on public.generation_runs for update
  using (auth.uid() = user_id);
