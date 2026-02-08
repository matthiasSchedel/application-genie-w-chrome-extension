-- ─── onboarding_question_sets ────────────────────────────────────────────────
create table if not exists public.onboarding_question_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  questions_json jsonb not null,
  status text not null default 'PENDING' check (status in ('PENDING', 'COMPLETED')),
  created_at timestamptz not null default now()
);

create index if not exists idx_oqs_user_id on public.onboarding_question_sets (user_id);

alter table public.onboarding_question_sets enable row level security;

create policy "Users can view own onboarding sets"
  on public.onboarding_question_sets for select
  using (auth.uid() = user_id);

create policy "Users can insert own onboarding sets"
  on public.onboarding_question_sets for insert
  with check (auth.uid() = user_id);

create policy "Users can update own onboarding sets"
  on public.onboarding_question_sets for update
  using (auth.uid() = user_id);

-- ─── user_knowledge ─────────────────────────────────────────────────────────
create table if not exists public.user_knowledge (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  question text not null,
  answer text not null,
  category text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_uk_user_id on public.user_knowledge (user_id);

alter table public.user_knowledge enable row level security;

create policy "Users can view own knowledge"
  on public.user_knowledge for select
  using (auth.uid() = user_id);

create policy "Users can insert own knowledge"
  on public.user_knowledge for insert
  with check (auth.uid() = user_id);

create policy "Users can update own knowledge"
  on public.user_knowledge for update
  using (auth.uid() = user_id);

create policy "Users can delete own knowledge"
  on public.user_knowledge for delete
  using (auth.uid() = user_id);

-- ─── user_plan ──────────────────────────────────────────────────────────────
create table if not exists public.user_plan (
  user_id uuid primary key references auth.users,
  plan text not null default 'FREE' check (plan in ('FREE', 'STANDARD', 'PREMIUM')),
  updated_at timestamptz not null default now()
);

alter table public.user_plan enable row level security;

create policy "Users can view own plan"
  on public.user_plan for select
  using (auth.uid() = user_id);

create policy "Users can insert own plan"
  on public.user_plan for insert
  with check (auth.uid() = user_id);

create policy "Users can update own plan"
  on public.user_plan for update
  using (auth.uid() = user_id);
