ROLE
You are a senior product engineer improving an existing working app. Make small, safe changes. Keep it backwards-compatible. Do NOT refactor core generation.

CURRENT STATE (post Prompt 7)

- LinkedIn connect + profile import into cvs.extracted_text (source_type=LINKEDIN) exists
- PDF upload still exists (reference CV)
- /api/cv/generate works
- /app/home analytics exists with context completeness score + charts + cat CTA
- /app/chat exists (two modes)
- left sidebar nav exists

GOAL
Implement a frictionless onboarding v1 that:

1. gets users to generate a first tailored CV in under 90 seconds
2. uses Context Completeness Score to show a SINGLE “Next Best Action”
3. never blocks generation (warn + nudge only)

SCOPE

A) Add onboarding state & first-run routing

- Add a server-side “onboarding status” calculation endpoint:
  GET /api/onboarding/status
  returns:
  {
  "hasReferenceText": boolean,
  "hasLinkedInConnected": boolean,
  "hasAnyGeneration": boolean,
  "completenessScore": number,
  "nextBestAction": {
  "id": string,
  "title": string,
  "description": string,
  "deepLink": string,
  "estimatedTimeSec": number
  }
  }

Logic (deterministic):

- If no reference text and no LinkedIn: next action = Connect LinkedIn (deepLink /app/settings?tab=linkedin)
- Else if no reference text but LinkedIn connected but import empty/failed: next action = Retry import (deepLink /app/settings?tab=linkedin)
- Else if has reference text but completenessScore < 70: next action = Start 2-minute chat (deepLink /app/chat?mode=preferences&autostart=1)
- Else if no generation exists: next action = Generate your first CV (deepLink /app/new)
- Else: next action = Improve results (deepLink /app/chat?mode=improve&autostart=1)

B) Minimal “Welcome” screen (non-blocking)

- Add /app/welcome page that is shown only when:
  - user has no reference text OR has no generation yet
- This page should have:
  - A single primary button = nextBestAction (from status endpoint)
  - Secondary buttons:
    - “Generate anyway” (links to /app/new)
    - “Skip for now” (links to /app/home)

C) Context score warnings (lightweight nudges)

- Add warning banner (non-blocking) on:
  - /app/new
  - extension popup (if feasible in this prompt, otherwise web only)
    Banner appears when completenessScore < 70:
    text: “Your context is {score}/100. Answer 3 quick questions to improve your next CV.”
    button: “Chat now” -> /app/chat?mode=preferences&autostart=1
    secondary: “Not now”

D) Update /app/home to emphasize “next best action”

- Above charts, show:
  - Context score big number
  - One “Next best action” card with a single CTA button
- Keep existing charts, but make this top area dominant.

DELIVERABLES

- /api/onboarding/status endpoint
- /app/welcome page + routing logic (only for first-run conditions)
- Warning banner component used on /app/new and optionally extension
- Updated /app/home top section
- README update: how to test onboarding flow

TEST PLAN (must include in README or notes)

1. New user -> /app should land on /app/welcome
2. Without LinkedIn and without CV -> next action = connect LinkedIn
3. After import -> next action becomes generate first CV
4. After first generation -> /app/welcome no longer shown (unless forced)
5. If completeness < 70 -> banner shows on /app/new with Chat CTA
