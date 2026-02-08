ROLE
You are a senior engineer improving an existing, working MVP codebase.
Do NOT re-architect core flows. Make incremental, backward-compatible improvements.

CURRENT STATE (already implemented)

- Supabase local dev + docker-compose
- Auth, RLS, Storage
- Reference CV upload + extraction
- Job text -> tailored CV JSON -> PDF generation
- /app/history and /app/job/[id] with PDF preview
- Chrome extension calls /api/cv/generate
- Basic user profile settings already exist

OBJECTIVE
Greatly improve:
A) PDF formatting quality using templates
B) Match score relevance + tailoring quality
C) User profile richness, including free-text context

SCOPE

1. PDF Template System (formatting upgrade)
   A) Implement a template system on top of the existing PDF renderer:

- Add at least 2 templates:
  - "DEFAULT_MODERN" (clean, modern, can use columns, subtle icons, optional accent color)
  - "COMPACT_PRO" (denser layout, optimized for longer experience)
- Template choice is stored in user profile and selectable in /app/settings.
- Do NOT restrict CV elements. Templates may include:
  - profile image
  - columns
  - icons
  - accent color
- Ensure deterministic rendering (no layout jitter).
- Add a small preview toggle in /app/job/[id] to switch template and re-render PDF (regenerates PDF and overwrites generated_cvs row).

2. Scoring + relevance quality upgrade
   B) Replace naive match score with structured relevance:

- Add a structured “job requirements extraction” step:
  {
  roleTitle,
  seniority,
  mustHaveSkills[],
  niceToHaveSkills[],
  responsibilities[],
  keywords[]
  }
- Add a grounding step mapping each requirement to evidence in the reference CV:
  {
  requirement,
  evidenceSnippets[],
  confidence (0–1),
  gapNote?
  }
- Compute matchScore in code (not LLM):
  - mustHaveSkills coverage: 50%
  - responsibilities alignment: 30%
  - seniority fit: 10%
  - keyword coverage: 10%
- Store structured relevance artifacts in summary_json (extend existing JSON).
- Tailored CV generation must use grounding map to avoid hallucination.

LLM usage constraints:

- Max 2 calls per generation:
  1. requirements + grounding extraction (strict JSON, Zod validated)
  2. tailored CV JSON generation (strict JSON)
- Keep backward compatibility with existing result_json consumers.

3. Richer user profile + free-text context
   C) Extend existing user profile:

- Ensure there is a free-text field user_context:
  - used to inject positioning, emphasis, constraints into generation prompt
- Ensure profile image, links, contact fields are already wired into rendering.
- Add UI hint near user_context:
  “This context is used to position you for roles (e.g. ‘Staff-level platform engineer with startup leadership background’).”

DELIVERABLES

- Incremental code changes only
- New templates integrated into existing renderer
- Updated LLM prompts + Zod schemas
- Updated /app/settings UI
- Updated /app/job/[id] template switch + re-render flow
- README update: “Templates & relevance scoring explained”

CONSTRAINTS

- Do not break existing data
- Do not remove old generated CVs
- Migrations must be backward-compatible
