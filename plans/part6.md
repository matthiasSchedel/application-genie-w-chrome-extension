ROLE
You are a senior engineer improving an existing working MVP repo. Do NOT re-architect the app. Make incremental, backward-compatible changes.

CURRENT STATE (already implemented)

- Supabase local dev + docker-compose
- Auth + RLS + Storage
- Reference CV upload + extraction
- /api/cv/generate generates tailored CV PDF from reference CV + job text (+ user profile context)
- /app/history and /app/job/[id] (with PDF preview)
- Chrome extension extracts job text and triggers generation

OBJECTIVE
Improve the CV generation pipeline using the new “Phase 3/4/5” system:
Phase 1: requirements extraction
Phase 2: grounding
Phase 3: optimization strategy (fitScore 0–10, bullet rewrite strategy, positioning narrative, salary rec)
Phase 4: document generation (structured JSON -> high-quality PDF)
Phase 5: auto-critique + refinement loop

IMPORTANT DESIGN DECISION
Keep the existing endpoint contract compatible:

- /api/cv/generate should still return { jobRecordId, generatedCvId, matchScore/fitScore, targetRoleTitle, notesForUser }
  Add new fields without breaking existing consumers.

IMPLEMENTATION REQUIREMENTS

A) Data model extensions (Supabase migrations + RLS)

1. Extend job_records.summary_json OR generated_cvs.summary_json to store:

- requirements (Phase 1 JSON)
- grounding (Phase 2 JSON)
- optimization (Phase 3 JSON)
- qualityChecks (Phase 5 summary)

2. Add new table generation_runs (optional but recommended):

- id uuid pk
- user_id uuid
- job_record_id uuid
- generated_cv_id uuid
- pipeline_version text
- inputs_json jsonb (hashes, sizes, toggles)
- created_at timestamptz
  RLS: user-only access.

B) Prompting system refactor (clean, testable)
Create /packages/shared/prompts with:

- REQUIREMENTS_AND_GROUNDING_PROMPT (strict JSON output)
- OPTIMIZATION_PROMPT (strict JSON output based on Prompt 6 Phase 3 schema)
- DOCUMENT_JSON_PROMPT OR DOCUMENT_SECTIONS_PROMPT (strict JSON sections suitable for renderer)
- AUTO_CRITIQUE_PROMPT (returns RefinementFeedback[])
- REFINEMENT_PROMPT (applies feedback to doc JSON, not raw text, if possible)

LLM Call Strategy (budgeted)
Goal: max 3 calls, ideally 2.
Recommended:

1. Call #1: Requirements + Grounding in one JSON output
2. Call #2: Optimization Strategy in one JSON output
3. Call #3: Document sections JSON generation AND (optional) auto-critique in the same response
   If auto-critique cannot be reliably merged, do Call #4 but only when needed.

C) Deterministic scoring improvements

- Store BOTH:
  - fitScore 0–10 (from optimization schema)
  - matchScore 0–100 (existing concept) optional
- Compute matchScore (0–100) deterministically from Phase 1/2 artifacts:
  - mustHave coverage weighted
  - responsibilities alignment weighted
  - keyword coverage weighted
    Keep current UI showing a score badge, but upgrade it to show fitScore + matchScore.

D) CV content quality rules (implement in prompts + validation)

- Enforce “Quantify Everything” and “Action verb first” in bullets.
- Add automatic checks in code:
  - any bullet without a number → flagged in autoCritique as CRITICAL
  - any bullet starting with weak phrases → flagged
- Evidence-based constraint:
  - do not fabricate companies, titles, dates
  - if a requirement is missing, use bridging language only (transferable skills), add notesForUser
- Support richer formatting (no blanket restrictions):
  - icons/columns/accent color/profile photo allowed as template features
  - renderer should handle these via template choice

E) Auto-critique + refinement loop (Phase 5)

- Implement a loop in /api/cv/generate:
  - Generate doc JSON
  - Auto-critique → RefinementFeedback[]
  - If quality score < threshold (e.g. 8/10) and iterations < 2:
    - Refine doc JSON using feedback
- Store:
  - critique feedback
  - refinementIterations
  - finalQualityScore
    in summary_json.

F) Output format for renderer
Do NOT switch to “DOCX-compatible markdown” as the primary internal representation.
Instead:

- Use structured “DocumentSections JSON” that your PDF renderer consumes.
- Optionally also generate a markdown representation for user viewing, but PDF must come from the structured representation.

G) UI updates (incremental)

- /app/job/[id] should show new panels (collapsed by default):
  - Fit analysis: strengths/gaps/bridgeable/dealbreakers
  - Optimization strategy highlights (title adjustment, opening strategy, tech stack highlight)
  - Quality checks (finalQualityScore, flagged bullets)
- Keep PDF preview exactly as-is; do not break.

H) Extension response improvements

- After generation, popup should display:
  - fitScore 0–10
  - top 2 strengths
  - top 2 gaps (if any)
  - link to report page
    Keep minimal UI changes.

DELIVERABLES

- Migrations + RLS
- New prompt modules + Zod schemas for each phase output
- Updated /api/cv/generate pipeline using the new phases
- Auto-critique + refinement loop + stored results
- UI enhancements on job detail
- README update: pipeline versioning, how to debug each phase locally

CONSTRAINTS

- Backward-compatible DB + API changes
- Keep local Supabase + docker-compose workflow intact
- Avoid huge refactors; incremental improvements only
