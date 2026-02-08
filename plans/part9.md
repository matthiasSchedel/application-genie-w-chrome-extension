ROLE
You are improving the “tight feedback loop” after a CV is generated. Keep it minimal and testable.

CURRENT STATE

- /app/job/[id] shows PDF preview
- optimization artifacts exist (fit analysis, critiques) OR at least a score + notes exist
- chat page exists and micro-question engine exists (from 8B)

GOAL
Turn the product into a loop:
Generate → Show result → Offer a 60-second improvement → Regenerate
All without sending users into long settings forms.

SCOPE

A) Add “Improve this CV in 60 seconds” panel on /app/job/[id]

- Show a compact card above the PDF preview:
  - “Improve this CV in 60 seconds”
  - button: “Answer 2 questions”
  - button: “Regenerate now”
- The “Answer 2 questions” button opens the micro-question modal (limit=2) with questions tailored to THIS job:
  - Use job requirements keywords to propose emphasis/tone/achievement prompt
  - You can reuse same question engine but allow passing a jobRecordId.

B) Show “What changed?” highlights (trust builder)

- When a CV is regenerated for the same job_record_id:
  - create a new generated_cvs row (versioning) OR store a version number
- Add a small “Changes” section:
  - 3–5 bullet highlights such as: - “Added keyword: X” - “Reframed bullet under Company Y” - “Moved Skill Z to top”
    Compute changes using:
  - stored document JSON sections OR summary_json fields
    No heavy diff algorithms; simple heuristics are fine.

C) Add “Version selector” on /app/job/[id]

- Dropdown: Version 1 / Version 2 / ...
- Selecting version updates:
  - PDF preview
  - changes panel

D) Minimal UX polish

- Keep it fast: avoid new pages.
- Keep it obvious: always provide “Download PDF”.

DELIVERABLES

- regeneration versioning (DB + UI)
- micro-question modal integration scoped to a job
- simple changes summary generator
- updated /api/cv/generate to support regenerate with jobRecordId/versioning if needed

TEST PLAN

1. Generate CV for a job -> version 1 exists
2. Click “Answer 2 questions” -> updates context -> regenerate -> version 2 exists
3. Version selector switches preview PDFs
4. Changes panel shows differences between v1 and v2
