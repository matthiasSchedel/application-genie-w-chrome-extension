Continue from the repo created in Step 1-2.

GOAL

Implement the Chrome extension that:

- detects job pages

- extracts job posting text

- calls the web app endpoint to generate a tailored CV PDF

- shows result + links to download/open

TECH

- Use a minimal MV3 setup with TypeScript. Choose:
  - Plasmo (fastest) OR Vite MV3 starter (less abstraction).

Pick one and implement fully.

EXTENSION UX (popup)

State 1: Not logged in

- message: “Login required”

- button: “Open web app to login” (opens [http://localhost:3000/login](http://localhost:3000/login))

State 2: Logged in but no reference CV

- message: “Upload your reference CV first”

- button: “Upload CV” (opens /app/upload-cv)

State 3: Non-job page

- message: “No job detected”

- button: “Generate anyway” (still extracts and proceeds)

State 4: Job page ready

- primary button: “Generate tailored CV”

- secondary: “Preview extracted text”

State 5: Loading

- spinner + “Generating…”

- cancel button

State 6: Result

- show matchScore + targetRoleTitle

- show 2-3 notesForUser

- buttons:
  - “Open report” (opens /app/job/[id])

  - “Download CV PDF” (opens signed download URL or /api/download route)

  - “Copy summary”

PAGE DETECTION + EXTRACTION

- Detect likely job posting by:
  - URL patterns: /jobs, /careers, /job, /apply, greenhouse, lever, workable, personio, smartrecruiters, ashby, etc.

  - keyword headings: Responsibilities, Requirements, Qualifications, Apply, Role

- Extract readable text:
  - prioritize <main>, <article>, or largest text container

  - strip nav/footer/aside if possible

  - produce plain text

- Truncate to safe max length before sending.

INTEGRATION REQUIREMENTS

- Extension must call the web app origin ([http://localhost:3000](http://localhost:3000)) so auth cookies apply.

- API endpoint to call:

  POST [http://localhost:3000/api/cv/generate](http://localhost:3000/api/cv/generate)

  with { url, pageTitle, jobText }

- Ensure fetch uses credentials:

  fetch(url, { method:"POST", credentials:"include", ... })

WEB APP UPDATES

- Add an endpoint to download generated PDF safely:

  GET /api/cv/download?jobRecordId=...
  - verifies ownership

  - returns signed URL redirect OR streams file

LOCAL DEV + DOCKER

- Update README with:
  - How to run Supabase local

  - How to run web via docker compose

  - How to run extension dev build

  - How to load unpacked extension

  - Full end-to-end debug steps:
    1. start supabase

    2. start web

    3. login

    4. upload reference CV

    5. open job page

    6. click extension -> generate -> download

OUTPUT FORMAT

- Provide full extension code under /apps/extension

- Provide updated README and any necessary config files

- Keep scope minimal; do not add cover letter generation.
