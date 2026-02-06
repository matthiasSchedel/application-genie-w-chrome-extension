-- Generated CVs table
create table public.generated_cvs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  job_record_id uuid references public.job_records(id) on delete cascade not null,
  file_path text not null,
  summary_json jsonb,
  created_at timestamptz default now() not null
);

-- Indexes
create index generated_cvs_user_id_idx on public.generated_cvs(user_id);
create index generated_cvs_job_record_id_idx on public.generated_cvs(job_record_id);

-- Enable RLS
alter table public.generated_cvs enable row level security;

-- RLS Policies
create policy "Users can view own generated CVs"
  on public.generated_cvs for select
  using (auth.uid() = user_id);

create policy "Users can insert own generated CVs"
  on public.generated_cvs for insert
  with check (auth.uid() = user_id);

create policy "Users can update own generated CVs"
  on public.generated_cvs for update
  using (auth.uid() = user_id);

create policy "Users can delete own generated CVs"
  on public.generated_cvs for delete
  using (auth.uid() = user_id);
