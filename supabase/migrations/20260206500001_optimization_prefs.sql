-- Add optimization_prefs jsonb column to user_profiles
-- Stores user career optimization preferences (goal, risk, role, etc.)

alter table public.user_profiles
  add column if not exists optimization_prefs jsonb default null;

-- No additional RLS needed — existing row-level policies on user_profiles
-- already restrict select/insert/update to auth.uid() = user_id.
