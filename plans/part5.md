ROLE
You are extending a working MVP codebase. Add features without breaking existing flows.

CURRENT STATE (already implemented)

- End-to-end tailored CV generation via web + extension
- User profiles exist
- /app/settings exists
- Extension popup integrates with /api/cv/generate

OBJECTIVE
Add:
A) Dynamic onboarding questions after reference CV upload
B) Simulated plans: Free / Standard / Premium
C) Extra job-specific questions for paid plans inside extension
D) Profile completeness warning before generation

SCOPE

1. Dynamic onboarding questions (post CV upload)
   A) After reference CV upload:

- Generate 8–12 tailored onboarding questions based on reference CV content.
- Questions focus on:
  - top skills
  - strongest achievements
  - role preferences
  - domains/industries
  - constraints (location, remote, languages)
- Store answers and use them in tailored CV generation.

Implementation (incremental):

- Add tables:
  - onboarding_question_sets (id, user_id, questions_json, status, created_at)
  - user_knowledge (id, user_id, question, answer, category, created_at)
- After CV upload:
  - server generates questions_json via LLM (strict schema)
  - redirect user to /app/onboarding
- /app/onboarding:
  - render questions
  - save answers to user_knowledge
  - mark set COMPLETED
- Generation pipeline must incorporate user_knowledge into prompts.

2. Simulated plans (no payments)
   B) Add table user_plan:

- user_id uuid PK
- plan enum FREE|STANDARD|PREMIUM default FREE
- updated_at timestamptz

UI:

- /app/settings shows plan selector (simulate subscription)
- Show “Plan: Free/Standard/Premium” badge in header

Behavior:

- FREE:
  - standard generation only
- STANDARD/PREMIUM:
  - get extra job-specific questions in extension
  - can access advanced templates (if implemented in Prompt 4)

3. Extra job-specific questions in extension (paid plans)
   C) For STANDARD/PREMIUM:

- Before calling /api/cv/generate from extension, show a small step:
  - Q1: “Which achievements should be highlighted for this role?”
  - Q2: “Which skills should be emphasized?”
  - Q3 (optional): “Any constraints for this application?”
- Persist answers in:
  job_generation_inputs (id, user_id, job_record_id, answers_json, created_at)
- Pass answers into /api/cv/generate and integrate into prompt.

4. Profile completeness warning
   D) Add endpoint GET /api/profile/completeness returning:
   {
   hasContact,
   hasAddress,
   hasProfileLink,
   isComplete
   }

- In extension popup:
  - Show warning banner above “Generate tailored CV” if incomplete
  - Button: “Open settings”
- On server:
  - Include a warning in notesForUser if profile incomplete (do not block generation)

DELIVERABLES

- New migrations + RLS
- Incremental backend + UI changes
- Extension UX updates
- README update: “Onboarding, plans, and profile completeness”

CONSTRAINTS

- Backward-compatible DB changes only
- Do not break existing /api/cv/generate contract
- No payments integration
