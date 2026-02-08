ROLE
You are extending the existing app with a minimal “micro-question” system that reduces friction. Keep it incremental and testable. Do NOT build a giant survey.

CURRENT STATE

- /app/chat exists
- completeness score endpoint exists (or implemented in 8A)
- user_profiles.user_context exists
- generation pipeline uses user_context and reference text

GOAL
Implement a “Micro-Questions Engine” that:

- selects the 2–3 highest-impact questions based on completeness breakdown
- supports one-tap answers (chips) and minimal typing
- updates user_context (and optionally user_knowledge) immediately
- boosts completeness score instantly (visible feedback)

SCOPE

A) Add a deterministic question catalog (no LLM required)
Create /packages/shared/onboardingQuestions.ts with:

- question id
- title
- prompt
- type: single_select | multi_select | text_short
- options (for select types)
- which completeness dimension it improves
- a function applyAnswerToProfileContext(answer) -> patch:
  - user_context_append string (structured)
  - optional profile field updates

Include at least these 6 questions:

1. Role focus: “What kind of roles are you targeting right now?”
   options: Staff/Lead Eng, Senior Eng, Solutions/SE, Data Eng, AdTech/Tracking, Product Eng
2. Emphasis: “What should your CV emphasize most?”
   options: Architecture, Business impact, Leadership, Hands-on execution, Data scale
3. Tone: “Tone preference?”
   options: Technical depth, Balanced, Business impact
4. Top achievements to lead with (text_short): “Name 1–2 wins you want highlighted”
5. Constraints: “Any constraints for jobs?”
   options: Remote only, Hybrid ok, Onsite ok, Location: Germany/EU/US, Travel ok
6. Links priority: “Which profiles matter most?”
   options: LinkedIn, GitHub, Personal site, Portfolio

B) Micro-question selection endpoint

- Add GET /api/onboarding/questions?limit=3
  It should:
- read completeness breakdown (contact/profile/reference/user_context)
- pick the 2–3 questions that most increase score (deterministic rules)
- return them with options

C) UI: “2-minute boost” modal + progress

- Add a reusable modal component that:
  - shows 1 question at a time
  - shows progress (1/3)
  - one-tap answers (chips)
  - “Skip” button
  - After submit: “Saved ✅ score +X” (calculate approximate delta)
- Trigger points:
  - From /app/home Next Best Action button when action is chat/questions
  - From warning banner “Chat now” -> open /app/chat OR open modal (choose one; simplest is a modal on /app/new)

D) Persistence

- Store answers:
  - Append to user_profiles.user_context (structured bullet list with timestamps)
  - Optionally store in user_knowledge table if present

E) Immediate feedback

- After completing questions:
  - refresh completeness score on page without reload
  - show “Regenerate for better CV” CTA

DELIVERABLES

- question catalog module
- /api/onboarding/questions endpoint
- /api/onboarding/answers endpoint (POST) to store answers
- micro-question modal UI
- wiring into /app/home and /app/new

TEST PLAN

1. With low completeness, /api/onboarding/questions returns 3 questions
2. Answering updates user_context
3. completeness score increases immediately
4. generation result uses the updated user_context (verify by adding a visible note in report metadata)
