-- User profiles table for storing template preferences, contact info, and user context
create table if not exists public.user_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  location text,
  profile_image_url text,
  links jsonb not null default '[]'::jsonb,
  preferred_template text not null default 'DEFAULT_MODERN',
  user_context text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Index for fast lookup
create index if not exists idx_user_profiles_user_id on public.user_profiles(user_id);

-- Enable RLS
alter table public.user_profiles enable row level security;

-- Users can view their own profile
create policy "Users can view own profile"
  on public.user_profiles for select
  using (auth.uid() = user_id);

-- Users can insert their own profile
create policy "Users can insert own profile"
  on public.user_profiles for insert
  with check (auth.uid() = user_id);

-- Users can update their own profile
create policy "Users can update own profile"
  on public.user_profiles for update
  using (auth.uid() = user_id);

-- Auto-update updated_at on change
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger on_user_profile_updated
  before update on public.user_profiles
  for each row
  execute function public.handle_updated_at();
