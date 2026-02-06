-- Enable RLS
alter table public.cvs enable row level security;
alter table public.job_records enable row level security;

-- CVs policies
create policy "Users can view own CVs"
  on public.cvs for select
  using (auth.uid() = user_id);

create policy "Users can insert own CVs"
  on public.cvs for insert
  with check (auth.uid() = user_id);

create policy "Users can update own CVs"
  on public.cvs for update
  using (auth.uid() = user_id);

create policy "Users can delete own CVs"
  on public.cvs for delete
  using (auth.uid() = user_id);

-- Job records policies
create policy "Users can view own job records"
  on public.job_records for select
  using (auth.uid() = user_id);

create policy "Users can insert own job records"
  on public.job_records for insert
  with check (auth.uid() = user_id);

create policy "Users can update own job records"
  on public.job_records for update
  using (auth.uid() = user_id);

create policy "Users can delete own job records"
  on public.job_records for delete
  using (auth.uid() = user_id);
