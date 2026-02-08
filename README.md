# Application Genie

Your AI-powered job application assistant. Upload your CV, browse job listings, and get personalized application materials instantly.

## Architecture Overview

This is a monorepo using Turborepo with the following structure:

```
application-genie-cursor/
├── apps/
│   ├── web/              # Next.js App Router application
│   └── extension/        # Chrome MV3 extension (Plasmo)
├── packages/
│   └── shared/           # Shared Zod schemas and types
└── supabase/             # Database migrations and config
```

### Tech Stack

- **Frontend**: Next.js 15 (App Router) + TypeScript + Tailwind CSS
- **Extension**: Chrome MV3 extension built with Plasmo + React
- **Backend**: Supabase (Auth, Postgres, Storage)
- **AI**: OpenAI GPT-4o for CV tailoring
- **PDF**: @react-pdf/renderer for ATS-friendly PDF generation
- **Monorepo**: Turborepo + pnpm workspaces
- **Database**: PostgreSQL (via Supabase)
- **Auth**: Supabase cookie-based authentication with SSR
- **Validation**: Zod schemas for type-safe data handling

## Prerequisites

Before you begin, ensure you have the following installed:

1. **Docker Desktop** - Required for running Supabase locally
   - Download from [docker.com](https://www.docker.com/products/docker-desktop)
   - Ensure Docker is running before starting Supabase

2. **Node.js 18+** - JavaScript runtime
   - Download from [nodejs.org](https://nodejs.org/)
   - Verify installation: `node --version`

3. **pnpm** - Fast, disk space efficient package manager
   ```bash
   npm install -g pnpm
   ```
   - Verify installation: `pnpm --version`

4. **Supabase CLI** - Local development environment
   ```bash
   # macOS
   brew install supabase/tap/supabase
   
   # Windows/Linux
   npm install -g supabase
   ```
   - Verify installation: `supabase --version`

## Getting Started

### 1. Install Dependencies

Clone the repository and install all dependencies:

```bash
# Install all dependencies across the monorepo
pnpm install
```

This will install dependencies for:
- Root workspace
- Next.js web app (`apps/web`)
- Shared package (`packages/shared`)

### 2. Start Supabase

Start the local Supabase stack (this will download Docker images on first run):

```bash
supabase start
```

**First run?** This will take a few minutes to download the required Docker images (~2GB).

Once started, you'll see output like:

```
Started supabase local development setup.

         API URL: http://localhost:54321
     GraphQL URL: http://localhost:54321/graphql/v1
          DB URL: postgresql://postgres:postgres@localhost:54322/postgres
      Studio URL: http://localhost:54323
    Inbucket URL: http://localhost:54324
      JWT secret: super-secret-jwt-token-with-at-least-32-characters-long
        anon key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
service_role key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Important**: Copy the `anon key` and `service_role key` for the next step.

### 3. Configure Environment Variables

Create a `.env.local` file in the web app directory:

```bash
# Copy the example file
cp .env.example apps/web/.env.local
```

Edit `apps/web/.env.local` and update with the keys from `supabase status`:

```env
# Supabase (from `supabase status`)
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here

# OpenAI (required for CV generation)
OPENAI_API_KEY=sk-your-openai-api-key-here

# Next.js
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Run the Application

You have two options to run the web application:

#### Option A: Development Mode (Recommended)

Run directly using Turborepo:

```bash
# From the root directory
pnpm dev
```

The app will be available at [http://localhost:3000](http://localhost:3000)

#### Option B: Docker Container

Run the Next.js app in a Docker container:

```bash
docker compose up
```

This will:
1. Check if Supabase is running
2. Build the Next.js app container
3. Start the development server
4. Enable hot reloading with volume mounts

**Note**: Supabase runs via CLI, not in docker-compose.

### 5. Access the Application

- **Web App**: [http://localhost:3000](http://localhost:3000)
- **Supabase Studio**: [http://localhost:54323](http://localhost:54323) - Database management UI
- **Inbucket**: [http://localhost:54324](http://localhost:54324) - Local email testing

## Chrome Extension

### Running the Extension (Dev Mode)

Start the Plasmo dev server which builds the extension and watches for changes:

```bash
cd apps/extension
pnpm dev
```

This creates the dev build at `apps/extension/build/chrome-mv3-dev/`.

### Loading the Extension in Chrome

1. Open Chrome and navigate to `chrome://extensions`
2. Enable **Developer mode** (toggle in the top-right corner)
3. Click **Load unpacked**
4. Select the directory: `apps/extension/build/chrome-mv3-dev`

The extension icon ("AG") will appear in your Chrome toolbar.

> **Tip:** Pin the extension for easy access — click the puzzle piece icon in the toolbar and pin "Application Genie".

### Building for Production

```bash
cd apps/extension
pnpm build
```

The production build is output to `apps/extension/build/chrome-mv3-prod/`.

### Extension States

The extension popup adapts to the current context:

| State | What you see | Action |
|-------|-------------|--------|
| **Not logged in** | "Login Required" | Opens web app login page |
| **No reference CV** | "Upload Your CV" | Opens CV upload page |
| **Non-job page** | "No Job Detected" | "Generate Anyway" or navigate to a job page |
| **Job page detected** | "Job Detected" + page title | "Generate Tailored CV" |
| **Generating** | Spinner + progress | Cancel button |
| **Result** | Match score + role title + notes | Open report, Download PDF, Copy summary |

### How Detection Works

The extension detects job pages using:
- **URL patterns**: `/jobs`, `/careers`, `/apply`, plus ATS platforms (Greenhouse, Lever, Workable, Personio, SmartRecruiters, Ashby, etc.)
- **Page content**: Headings containing keywords like "Responsibilities", "Requirements", "Qualifications", "Apply"

Text extraction strips navigation/footer/sidebar elements and focuses on the main content area, truncating to 15k characters.

## Full End-to-End Flow (with Extension)

1. **Start Supabase**: `supabase start`
2. **Start the web app**: `pnpm dev` (from root)
3. **Start the extension**: `cd apps/extension && pnpm dev`
4. **Load the extension**: `chrome://extensions` → Load unpacked → select `build/chrome-mv3-dev`
5. **Sign in**: Navigate to [http://localhost:3000/login](http://localhost:3000/login) and create an account
6. **Upload reference CV**: Go to [/app/upload-cv](http://localhost:3000/app/upload-cv) and upload your CV PDF
7. **Browse a job posting**: Open any job listing page (e.g., on LinkedIn, Greenhouse, Lever)
8. **Click the extension icon**: The popup should show "Job Detected"
9. **Click "Generate Tailored CV"**: Wait 15–30 seconds for generation
10. **Review results**: See match score and notes, then "Open Report" or "Download PDF"

## End-to-End Testing (Without Extension)

You can test the full CV generation flow using the web UI alone:

1. **Sign up / Sign in** at [http://localhost:3000/login](http://localhost:3000/login)
2. **Upload your reference CV** at [/app/upload-cv](http://localhost:3000/app/upload-cv) — any PDF with text
3. **Generate a tailored CV** at [/app/new](http://localhost:3000/app/new):
   - Paste a job posting URL (e.g. `https://example.com/jobs/engineer`)
   - Optionally add a page title
   - Paste the full job description text
   - Click "Generate Tailored CV PDF"
4. **Review** on the job detail page — download the PDF, check the match score and skills
5. **Browse history** at [/app/history](http://localhost:3000/app/history)

## Database Management

### View Database in Supabase Studio

Navigate to [http://localhost:54323](http://localhost:54323) to:
- Browse tables (`cvs`, `job_records`, `generated_cvs`)
- View and edit data
- Test RLS policies
- Manage storage buckets
- View auth users

### Create a New Migration

```bash
supabase migration new migration_name
```

Edit the generated file in `supabase/migrations/`, then apply it:

```bash
supabase db reset
```

### Reset Database

To reset your local database to a clean state and re-run all migrations:

```bash
supabase db reset
```

**Warning**: This will delete all local data.

### Apply Migrations to Remote

When deploying to production:

```bash
supabase db push
```

## Project Structure

```
application-genie-cursor/
├── apps/
│   ├── web/                      # Next.js application
│   │   ├── src/
│   │   │   ├── app/              # App Router pages
│   │   │   │   ├── login/        # Login page
│   │   │   │   ├── app/          # Protected routes
│   │   │   │   │   ├── page.tsx       # Dashboard
│   │   │   │   │   ├── upload-cv/     # CV upload page
│   │   │   │   │   ├── new/           # New job + generate
│   │   │   │   │   ├── history/       # Job history list
│   │   │   │   │   ├── settings/      # Profile, template, context
│   │   │   │   │   └── job/[id]/      # Job detail + template switch
│   │   │   │   ├── api/
│   │   │   │   │   ├── cv/            # CV API routes
│   │   │   │   │   │   ├── upload/        # CV upload endpoint
│   │   │   │   │   │   ├── generate/      # CV generation endpoint
│   │   │   │   │   │   └── download/[id]/ # PDF download endpoint
│   │   │   │   │   ├── auth/
│   │   │   │   │   │   └── status/    # Auth status (for extension)
│   │   │   │   │   └── profile/       # User profile GET/PUT
│   │   │   │   └── auth/
│   │   │   │       └── callback/ # Auth callback handler
│   │   │   ├── lib/
│   │   │   │   ├── supabase/     # Supabase clients
│   │   │   │   │   ├── client.ts      # Browser client
│   │   │   │   │   ├── server.ts      # Server component client
│   │   │   │   │   ├── admin.ts       # Service role client
│   │   │   │   │   └── middleware.ts   # Middleware client
│   │   │   │   ├── llm/          # LLM integration
│   │   │   │   │   ├── extract-requirements.ts # Requirements + grounding
│   │   │   │   │   ├── generate-cv.ts          # Tailored CV generation
│   │   │   │   │   └── compute-score.ts        # Deterministic scoring
│   │   │   │   └── pdf/          # PDF rendering
│   │   │   │       ├── render-cv.tsx            # Template-aware renderer
│   │   │   │       └── templates/               # PDF templates
│   │   │   │           ├── default-modern.tsx
│   │   │   │           ├── compact-pro.tsx
│   │   │   │           └── index.ts
│   │   │   └── middleware.ts     # Route protection + CORS
│   │   ├── public/               # Static assets
│   │   ├── package.json
│   │   └── next.config.ts
│   │
│   └── extension/                # Chrome MV3 Extension (Plasmo)
│       ├── popup.tsx             # Popup UI (6 states)
│       ├── popup.css             # Popup styles
│       ├── contents/
│       │   └── job-detector.ts   # Content script: detect + extract
│       ├── lib/
│       │   ├── api.ts            # Web app API client
│       │   ├── detector.ts       # Job page detection logic
│       │   └── extractor.ts      # Page text extraction logic
│       ├── assets/
│       │   └── icon.png          # Extension icon
│       └── package.json          # Plasmo config + manifest
│
├── packages/
│   └── shared/                   # Shared code
│       └── src/
│           └── schemas/          # Zod schemas
│               ├── cv.ts              # CV validation
│               ├── job-record.ts      # Job record validation
│               ├── generated-cv.ts    # Generated CV + LLM output
│               ├── user-profile.ts    # User profile + templates
│               └── job-requirements.ts # Requirements + grounding
│
├── supabase/
│   ├── config.toml               # Supabase configuration
│   ├── seed.sql                  # Seed data
│   └── migrations/               # Database migrations
│       ├── 20260205000001_initial_schema.sql
│       ├── 20260205000002_enable_rls.sql
│       ├── 20260205000003_storage_bucket.sql
│       ├── 20260206000001_generated_cvs.sql
│       └── 20260206100001_user_profiles.sql
│
├── package.json                  # Root workspace config
├── pnpm-workspace.yaml           # pnpm workspace definition
├── turbo.json                    # Turborepo pipeline config
└── docker-compose.yml            # Docker configuration
```

## Database Schema

### Tables

#### `cvs`
Stores user CV files and extracted text.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | Foreign key to auth.users |
| file_path | text | Storage path to CV file |
| extracted_text | text | Extracted text from CV |
| created_at | timestamptz | Creation timestamp |

#### `job_records`
Stores job listings captured by the browser extension.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | Foreign key to auth.users |
| url | text | Job listing URL |
| url_hash | text | Hash of URL for deduplication |
| page_title | text | Job page title |
| domain | text | Domain of job listing |
| job_text | text | Extracted job description |
| result_json | jsonb | AI-generated application data |
| created_at | timestamptz | Creation timestamp |

#### `generated_cvs`
Stores generated tailored CV PDFs and their structured data.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | Foreign key to auth.users |
| job_record_id | uuid | Foreign key to job_records |
| file_path | text | Storage path to generated PDF |
| summary_json | jsonb | Structured CV data (match score, skills, experience) |
| created_at | timestamptz | Creation timestamp |

#### `user_profiles`
Stores user profile, template preference, and positioning context.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | Foreign key to auth.users (unique) |
| full_name | text | Display name for CV header |
| phone | text | Phone number for CV header |
| location | text | Location for CV header |
| profile_image_url | text | Profile image URL |
| links | jsonb | Array of {label, url} link objects |
| preferred_template | text | DEFAULT_MODERN or COMPACT_PRO |
| user_context | text | Free-text positioning context for AI |
| created_at | timestamptz | Creation timestamp |
| updated_at | timestamptz | Last update timestamp |

### Storage

#### `cvs` bucket
Private bucket for storing user CV files.
- Reference CVs: `{user_id}/reference/{uuid}.pdf`
- Generated CVs: `{user_id}/generated/{job_record_id}.pdf`
- RLS policies ensure users can only access their own files

## Authentication

The app uses Supabase's cookie-based authentication with SSR support:

1. **Login/Signup**: `/login` page with email/password
2. **Protected Routes**: All `/app/*` routes require authentication
3. **Middleware**: Automatically refreshes sessions and redirects unauthenticated users
4. **Sign Out**: POST to `/auth/signout`

### Creating a Test User

1. Navigate to [http://localhost:3000/login](http://localhost:3000/login)
2. Click "Don't have an account? Sign up"
3. Enter email and password
4. Check [Inbucket](http://localhost:54324) for the confirmation email
5. Click the confirmation link
6. Sign in with your credentials

## Development Workflow

### Running Tests

```bash
pnpm test
```

### Linting

```bash
pnpm lint
```

### Type Checking

```bash
# Check all packages
pnpm turbo run lint
```

### Building for Production

```bash
pnpm build
```

### Cleaning Build Artifacts

```bash
pnpm clean
```

## Troubleshooting

### Port Already in Use

If you see "port already in use" errors:

```bash
# Check what's using the port
lsof -i :3000  # or :54321, :54322, etc.

# Kill the process
kill -9 <PID>
```

### Supabase Won't Start

1. Ensure Docker Desktop is running
2. Check Docker has enough resources (recommended: 4GB RAM, 2 CPUs)
3. Try stopping and restarting:
   ```bash
   supabase stop
   supabase start
   ```

### Database Connection Errors

1. Verify Supabase is running: `supabase status`
2. Check environment variables in `apps/web/.env.local`
3. Ensure the `NEXT_PUBLIC_SUPABASE_URL` is `http://localhost:54321`

### Module Not Found Errors

```bash
# Clean and reinstall dependencies
pnpm clean
rm -rf node_modules apps/*/node_modules packages/*/node_modules
pnpm install
```

### Docker Build Fails

```bash
# Rebuild without cache
docker compose build --no-cache
```

## Stopping Services

### Stop Next.js

- **Development mode**: Press `Ctrl+C` in the terminal
- **Docker mode**: `docker compose down`

### Stop Supabase

```bash
supabase stop
```

This stops all Supabase Docker containers but preserves your data.

To completely remove Supabase data:

```bash
supabase stop --no-backup
```

## Templates & Relevance Scoring

### PDF Templates

Application Genie includes two professionally designed CV templates:

| Template | Description |
|----------|-------------|
| **Default Modern** | Clean, modern layout with indigo accent color, section icons, two-column header (name + contact info), and colored skill badges. Great for most roles. |
| **Compact Pro** | Dense, content-focused layout with smaller fonts, tighter spacing, and inline skill categories. Optimized for candidates with extensive experience (2+ pages). |

**Choosing a template:**
- Set your default in **Settings** (`/app/settings`)
- Switch templates per-job on the **Job Detail** page using the template dropdown (re-renders the PDF without re-running the AI)

Both templates pull contact information from your **user profile** (name, phone, location, links), so be sure to fill in your Settings page for the best results.

### Relevance Scoring

Match scores are computed **deterministically** (not by the AI) using a structured 2-step process:

**Step 1 — Requirements Extraction + Grounding (LLM Call 1):**
The AI extracts structured requirements from the job posting (must-have skills, nice-to-haves, responsibilities, keywords, seniority level) and maps each one to evidence from your reference CV with a confidence score (0–1).

**Step 2 — Tailored CV Generation (LLM Call 2):**
The AI generates the tailored CV using the grounding map to ensure factuality. Your **positioning context** (from Settings) is also injected to guide emphasis and framing.

**Score Formula:**

| Component | Weight | Description |
|-----------|--------|-------------|
| Must-Have Skills | 50% | Percentage of required skills with evidence (confidence >= 0.4) |
| Responsibilities | 30% | Percentage of responsibilities with alignment (confidence >= 0.3) |
| Seniority Fit | 10% | How well your experience level matches the role |
| Keywords | 10% | Coverage of industry terms and technologies |

The score breakdown is visible on each **Job Detail** page with per-component progress bars.

### User Context

The **Positioning Context** field in Settings lets you guide the AI with free-text instructions like:
- *"Staff-level platform engineer with startup leadership background"*
- *"Emphasize cloud architecture and data pipeline design over management experience"*
- *"Focus on AWS and Kubernetes certifications, de-emphasize frontend work"*

This context is injected into every generation prompt, giving you control over how your experience is framed without editing your reference CV.

## What's Next?

Future development may include:

- **Application Tracking**: Manage application status and follow-ups
- **Cover Letter Generation**: AI-powered cover letters
- **Deployment**: Production Supabase + hosted web app + Chrome Web Store listing

## Testing the Onboarding Flow

The onboarding system guides first-time users to generate a tailored CV in under 90 seconds. Use this checklist to verify the flow:

1. **New user lands on `/app/welcome`** — Sign up a new account, navigate to `/app`. You should be redirected to `/app/welcome` because there is no reference CV and no generation yet.

2. **Without CV -> next action = Upload CV** — On the welcome page the primary CTA should say "Upload your reference CV" and link to `/app/upload-cv`.

3. **After CV upload -> next action updates** — Upload a reference CV PDF. Return to `/app/welcome`. If the completeness score is still below 70 the next action should be "Answer quick questions" (linking to `/app/onboarding`). If the score is >= 70, the next action should be "Generate your first CV".

4. **After first generation -> welcome no longer shown** — Generate a tailored CV via `/app/new`. Navigate to `/app`. You should **not** be redirected to `/app/welcome` — instead you see the dashboard with the context score and next-best-action card at the top.

5. **Completeness < 70 -> banner on `/app/new`** — If the user has a reference CV but hasn't answered onboarding questions (score < 70), visiting `/app/new` should show an amber warning banner above the form: *"Your context is {score}/100. Answer 3 quick questions to improve your next CV."* with an "Answer now" button and a "Not now" dismiss option.

### Onboarding Status API

You can inspect the raw status at any time:

```bash
# Requires an active session cookie
curl http://localhost:3000/api/onboarding/status
```

Returns `{ hasReferenceText, hasLinkedInConnected, hasAnyGeneration, completenessScore, nextBestAction }`.

## Contributing

1. Create a feature branch: `git checkout -b feature/your-feature`
2. Make your changes
3. Run linting and type checks: `pnpm lint`
4. Commit your changes: `git commit -m "Add your feature"`
5. Push to the branch: `git push origin feature/your-feature`

## License

MIT
