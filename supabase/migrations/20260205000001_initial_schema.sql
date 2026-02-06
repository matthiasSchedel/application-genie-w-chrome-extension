-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- CVs table
create table public.cvs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  file_path text not null,
  extracted_text text,
  created_at timestamptz default now() not null
);

-- Job records table
create table public.job_records (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  url text not null,
  url_hash text not null,
  page_title text,
  domain text not null,
  job_text text,
  result_json jsonb,
  created_at timestamptz default now() not null
);

-- Indexes for performance
create index cvs_user_id_idx on public.cvs(user_id);
create index job_records_user_id_idx on public.job_records(user_id);
create index job_records_url_hash_idx on public.job_records(url_hash);
create unique index job_records_user_url_hash_idx on public.job_records(user_id, url_hash);
