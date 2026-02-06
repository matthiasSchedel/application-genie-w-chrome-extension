# Application Genie

Your AI-powered job application assistant. Upload your CV, browse job listings, and get personalized application materials instantly.

## Architecture Overview

This is a monorepo using Turborepo with the following structure:

```
application-genie-cursor/
├── apps/
│   └── web/              # Next.js App Router application
├── packages/
│   └── shared/           # Shared Zod schemas and types
└── supabase/             # Database migrations and config
```

### Tech Stack

- **Frontend**: Next.js 15 (App Router) + TypeScript + Tailwind CSS
- **Backend**: Supabase (Auth, Postgres, Storage)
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

## Database Management

### View Database in Supabase Studio

Navigate to [http://localhost:54323](http://localhost:54323) to:
- Browse tables (`cvs`, `job_records`)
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
│   └── web/                      # Next.js application
│       ├── src/
│       │   ├── app/              # App Router pages
│       │   │   ├── (auth)/
│       │   │   │   └── login/    # Login page
│       │   │   ├── app/          # Protected routes
│       │   │   │   └── page.tsx  # Dashboard
│       │   │   └── auth/
│       │   │       └── callback/ # Auth callback handler
│       │   ├── lib/
│       │   │   └── supabase/     # Supabase clients
│       │   │       ├── client.ts      # Browser client
│       │   │       ├── server.ts      # Server component client
│       │   │       └── middleware.ts  # Middleware client
│       │   └── middleware.ts     # Route protection
│       ├── public/               # Static assets
│       ├── package.json
│       └── next.config.ts
│
├── packages/
│   └── shared/                   # Shared code
│       └── src/
│           └── schemas/          # Zod schemas
│               ├── cv.ts         # CV validation
│               └── job-record.ts # Job record validation
│
├── supabase/
│   ├── config.toml               # Supabase configuration
│   ├── seed.sql                  # Seed data
│   └── migrations/               # Database migrations
│       ├── 20260205000001_initial_schema.sql
│       ├── 20260205000002_enable_rls.sql
│       └── 20260205000003_storage_bucket.sql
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

### Storage

#### `cvs` bucket
Private bucket for storing user CV files.
- Path structure: `{user_id}/{filename}`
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

## What's Next?

This MVP provides the foundation. Future development will include:

- **CV Upload**: File upload UI and text extraction
- **Browser Extension**: Capture job listings while browsing
- **AI Integration**: Generate personalized cover letters and applications
- **Application Tracking**: Manage application status and follow-ups

## Contributing

1. Create a feature branch: `git checkout -b feature/your-feature`
2. Make your changes
3. Run linting and type checks: `pnpm lint`
4. Commit your changes: `git commit -m "Add your feature"`
5. Push to the branch: `git push origin feature/your-feature`

## License

MIT
