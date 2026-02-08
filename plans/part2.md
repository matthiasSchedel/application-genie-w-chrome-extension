Continue from the repo created in Step 1.

PRIMARY MVP VALUE
Generate a tailored CV PDF for a job posting page using:

- reference CV PDF (uploaded once)
- extracted job text (from extension later; for now allow manual paste)
  This is the main use case. Match score is optional metadata.

IMPLEMENT NOW
A) Reference CV upload (web)

- Page: /app/upload-cv
- UI:
  - Choose file (PDF)
  - Button: “Upload Reference CV”
  - Status: upload + extraction progress
  - After success: “Reference CV saved ✅”
- API: POST /api/cv/upload (multipart)
  - store PDF to Supabase Storage bucket “cvs” path `${userId}/reference/${uuid}.pdf`
  - extract text from PDF using Node (pdf-parse)
  - upsert into cvs table (1 reference CV per user; overwrite allowed)

B) Job record creation (web manual entry for now)

- Page: /app/new
- UI fields:
  - URL (text input)
  - Page title (optional)
  - Job text (textarea)
  - Button: “Generate tailored CV PDF”
- When pressed:
  1. Create job_record row (with url_hash, domain, truncated job_text).
  2. Generate tailored CV content via LLM.
  3. Render PDF from that content.
  4. Upload generated PDF to Supabase Storage bucket “cvs” path `${userId}/generated/${jobRecordId}.pdf`
  5. Create generated_cvs row with file_path and summary_json.
  6. Redirect to /app/job/[id]

C) Tailored CV generation (LLM + strict schema)

- Endpoint: POST /api/cv/generate
  input: { url, pageTitle?, jobText }
- Must require:
  - authenticated user
  - reference CV exists
- Must truncate jobText (10k–15k chars)
- Must create job_record + generated_cvs atomically as much as reasonable (transaction-like behavior).
- Cache rule (optional): if a generated CV exists for same user_id + url_hash within 24h, return existing.

LLM OUTPUT SCHEMA (STRICT JSON validated by Zod)
Return ONLY JSON:
{
"matchScore": number (0-100),
"targetRoleTitle": string,
"summary": string, // 2-3 lines
"skills": string[], // curated, max 12
"experience": [
{
"company": string,
"title": string,
"dates": string,
"bullets": string[] // 3-5 bullets, rewritten for job
}
],
"projects": [
{ "name": string, "bullets": string[] }
],
"education": [{ "name": string, "details": string }]
"notesForUser": string[] // short warnings/choices
}

RULES FOR GENERATION

- Keep factuality: do not invent companies, degrees, or dates.
- You may rephrase, reorder, and emphasize existing material from the reference CV.
- If job requires something not in CV, add it ONLY as “highlight transferable experience” not as fake experience.
- Preserve a clean, ATS-friendly structure.
- Keep to 1 page unless reference CV is clearly 2 pages; prefer 1 page.

PDF RENDERING (server-side)

- Generate a clean, ATS-friendly PDF.
- Choose ONE approach:
  1. Use `@react-pdf/renderer` to render from JSON
     OR
  2. Use HTML template + Playwright/Puppeteer to print to PDF
     Pick the fastest/reliable for local dev and Docker.

WEB PAGES (minimal)

- /app/history: list of job_records with:
  - title/domain/date
  - badge matchScore (optional)
  - button “Open”
- /app/job/[id]: detail page with:
  - buttons:
    - “Download tailored CV PDF”
    - “Open original URL”
    - “Generate again”
  - show small preview: summary, top skills, notesForUser

SECURITY / PRIVACY

- Never log raw CV or job text
- Use service role key only server-side
- Enforce RLS on table access
- Use signed URL for downloading PDFs or proxy download via server route

LOCAL DEV

- Update README with:
  - env vars including OPENAI_API_KEY
  - how to test generation end-to-end without extension using /app/new

OUTPUT FORMAT

- Provide code by file path
- Include Zod schemas in /packages/shared
- Include minimal tests for schema validation and one API route if feasible
