ROLE

You are a senior full-stack engineer. Build a minimal, production-shaped MVP with strong local dev ergonomics.

OBJECTIVE

Create repo scaffolding for “Tailored CV Generator”:

- Next.js App Router web app

- Supabase Auth + Postgres + Storage

- Local Supabase via Supabase CLI (Docker-based)

- docker-compose to run the web app (Supabase via CLI; document both)

- SQL migrations + RLS

- README with full local debug instructions

SCOPE (do NOT implement yet)

- Do NOT implement extension code

- Do NOT implement CV generation yet

- Do NOT implement LLM calls yet

REPO STRUCTURE (required)

/

  apps/

    web/                # Next.js App Router

    extension/          # placeholder folder only in this step

  packages/

    shared/             # zod schemas/types placeholders

  supabase/

    migrations/

    seed.sql (optional)

  docker-compose.yml

  [README.md](http://README.md)

SUPABASE SCHEMA (SQL migrations)

Tables:

1) cvs

- id uuid PK default gen_random_uuid()

- user_id uuid references auth.users(id) not null

- file_path text not null              -- storage path for reference CV PDF

- extracted_text text not null         -- extracted reference CV text

- created_at timestamptz default now()

2) job_records

- id uuid PK default gen_random_uuid()

- user_id uuid references auth.users(id) not null

- url text not null

- url_hash text not null

- page_title text

- domain text

- job_text text not null               -- extracted job text (truncated)

- created_at timestamptz default now()

3) generated_cvs

- id uuid PK default gen_random_uuid()

- user_id uuid references auth.users(id) not null

- job_record_id uuid references job_records(id) not null

- file_path text not null              -- storage path for generated tailored CV PDF

- summary_json jsonb                   -- {matchScore?, keyChanges?, notes?}

- created_at timestamptz default now()

RLS POLICIES (required)

- Enable RLS on all tables.

- Policies so a user can only select/insert/update/delete rows where user_id = auth.uid().

STORAGE (required)

- Create bucket “cvs” private:

  - store reference CVs and generated CV PDFs under `${userId}/...`

- Storage access should be done server-side (using service role) or via signed URLs.

AUTH (Next.js best practice)

- Implement cookie-based Supabase auth for App Router:

  - /login page (email + magic link or email/password; pick simplest that works locally)

  - middleware to protect /app/*

- Provide a minimal /app layout with header links:

  - Upload CV

  - History

  - Logout

LOCAL DEV REQUIREMENTS

- supabase start / stop / db reset documented.

- docker-compose.yml for web app dev server (ports, env vars).

- README with step-by-step instructions:

  - prerequisites: Docker + Supabase CLI + pnpm

  - how to run Supabase locally

  - how to run web app locally (compose)

  - env vars to set

OUTPUT FORMAT

- Provide code organized by file path with complete contents.

- Provide concise run instructions.

- Keep scope minimal but runnable.