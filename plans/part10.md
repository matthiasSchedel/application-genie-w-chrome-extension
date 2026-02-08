ROLE
You are extending a working MVP repo with a friction-minimized preferences capture flow.
Make incremental, testable changes. Do NOT refactor core generation.

CURRENT STATE (post Prompt 7, and ideally post 8A/8B)

- user_profiles.user_context exists and is used in generation
- chatbot exists
- completeness scoring exists (or can be extended)
- micro-question engine may exist (if 8B is implemented)

OBJECTIVE
Add a hyper-fast questionnaire (mostly one-tap) that captures what the user is optimizing for:

- cash vs growth vs learning vs stability vs impact
- role type preferences (IC vs leadership)
- risk tolerance
- time horizon
- constraints (remote, travel, industry)
  These signals must improve CV tailoring and coaching.

DESIGN PRINCIPLES

- Must be completable in 20–40 seconds.
- Default answers pre-selected.
- 90% chips/toggles/sliders; minimal typing.
- Questions shown one at a time with progress indicator (1/6).
- At end: show “Saved ✅ +X context score” and CTA “Regenerate next CV”.

SCOPE

A) Data model
Extend user_profiles with a new jsonb column:

- optimization_prefs jsonb
  Structure:
  {
  "primaryGoal": "cash"|"growth"|"learning"|"stability"|"impact"|"flexibility",
  "secondaryGoals": string[],
  "riskTolerance": "low"|"medium"|"high",
  "roleOrientation": "ic"|"leadership"|"hybrid",
  "timeHorizon": "now"|"3mo"|"6mo"|"12mo+",
  "workStyle": { "remote": boolean, "hybrid": boolean, "onsite": boolean, "travel": "none"|"some"|"often" },
  "companyStage": "startup"|"scaleup"|"enterprise"|"no_preference",
  "compensationPreference": { "cash": boolean, "equity": boolean, "bonus": boolean },
  "locationConstraint": "anywhere"|"eu"|"germany"|"city_specific",
  "industryPreferences": string[]
  }

Add a migration + RLS remains user-owned only.

B) Optimized question set (fastest completion)
Implement a new question catalog: /packages/shared/optimizationQuestions.ts

Questions (one at a time):

1. Primary goal (single_select chips, REQUIRED)
   - “What are you optimizing for most right now?”
   - chips: Cash 💰 / Growth 📈 / Learning 🧠 / Stability 🧱 / Impact 🌍 / Flexibility 🕊️
     default: Growth

2. Secondary goals (multi_select chips, optional)
   - “Pick up to 2 secondary goals”
   - same chips as above
   - enforce max=2

3. Role orientation (single_select)
   - “What kind of role do you want?”
   - chips: Individual contributor / Leadership / Hybrid
     default: Hybrid

4. Risk tolerance (single_select)
   - “How much risk are you ok with?”
   - chips: Low / Medium / High
     default: Medium

5. Time horizon (single_select)
   - “When do you want the best outcome?”
   - chips: Now (urgent) / 3 months / 6 months / 12+ months
     default: 6 months

6. Work style + compensation preference (two quick mini-steps)
   - Work style chips: Remote / Hybrid / Onsite (multi-select, default Remote+Hybrid)
   - Compensation chips: Cash / Equity / Bonus (multi-select, default Cash)

Optional “Skip” for Q2 and Q6 subparts, but not Q1.

C) API endpoints

- GET /api/preferences/optimization
  returns current optimization_prefs or defaults
- POST /api/preferences/optimization
  accepts partial updates and stores in user_profiles.optimization_prefs
- Update completeness scoring to include:
  - optimization_prefs present = +10 points (or dimension “preferenceContext”)

D) UI integration (minimal friction)

1. Add a “Quick Preferences” card on /app/home:

- shows primaryGoal
- button: “Set preferences (30 seconds)”
- shows if missing: “Not set yet” and increases Next Best Action priority.

2. Add modal or dedicated page /app/preferences:

- one question at a time
- progress indicator
- one-tap chips
- end screen: “Saved ✅”
- CTA: “Regenerate next CV” -> /app/new

E) Generation usage
Update /api/cv/generate prompt inputs to include optimization_prefs:

- If primaryGoal = cash:
  - emphasize business impact, revenue, ROI, negotiation anchors
- If growth:
  - emphasize scope, leadership, scaling, trajectory
- If learning:
  - emphasize adaptability, breadth, curiosity, fast ramp
- If stability:
  - emphasize reliability, process, compliance, long-term improvements
- If impact:
  - emphasize mission alignment, user outcomes, meaningful projects
- If flexibility:
  - emphasize autonomy, async collaboration, self-direction

Also use:

- roleOrientation to adjust tone and emphasis
- riskTolerance to suggest startup vs enterprise positioning in notesForUser (optional)

IMPORTANT: do not overwrite existing user_context; append a structured summary like:
“Optimization prefs: primary=cash, secondary=[impact], role=hybrid, risk=medium, horizon=6mo, workstyle=remote+hybrid, comp=cash.”

DELIVERABLES

- Migration for user_profiles.optimization_prefs
- Question catalog implementation
- API endpoints (GET/POST)
- UI flow (modal or page) with progress + one-tap answers
- Updated completeness scoring integration
- Updated /api/cv/generate prompt to incorporate prefs
- README: how to test quickly

TEST PLAN

1. New user: /app/home shows “Set preferences (30 seconds)”
2. Complete flow in <40 seconds, no typing required
3. user_profiles.optimization_prefs saved
4. completeness score increases
5. Generate CV; ensure output notes mention the preferences were used (debug-only)
