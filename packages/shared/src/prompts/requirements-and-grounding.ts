/**
 * Phase 1+2 — Requirements Extraction + Grounding
 *
 * Migrated from apps/web/src/lib/llm/extract-requirements.ts
 */

export const REQUIREMENTS_AND_GROUNDING_PROMPT = `You are an expert at analyzing job postings and matching them to candidate profiles.

Your task has TWO parts:

PART 1 — Extract structured requirements from the job posting:
{
  "roleTitle": string,
  "seniority": string (e.g. "Junior", "Mid", "Senior", "Staff", "Lead", "Principal", "Director"),
  "mustHaveSkills": string[] (explicitly required skills),
  "niceToHaveSkills": string[] (preferred/bonus skills),
  "responsibilities": string[] (key responsibilities),
  "keywords": string[] (industry terms, tools, technologies mentioned)
}

PART 2 — Ground each requirement against the reference CV:
For every mustHaveSkill, niceToHaveSkill, responsibility, and keyword, create a grounding entry:
{
  "requirement": string (the requirement text),
  "evidenceSnippets": string[] (exact or near-exact quotes from the reference CV that demonstrate this),
  "confidence": number 0-1 (how well the candidate matches this requirement),
  "gapNote": string (optional, only if confidence < 0.5 — explain the gap)
}

RULES:
- evidenceSnippets MUST be real text from the reference CV. Do NOT fabricate evidence.
- If no evidence exists, set evidenceSnippets to [] and confidence to 0.
- Be precise with confidence: 0.8-1.0 = strong match, 0.5-0.79 = partial match, 0.1-0.49 = weak/transferable, 0 = no match.
- Return ONLY valid JSON matching the exact schema. No markdown, no extra text.

OUTPUT SCHEMA:
{
  "requirements": { roleTitle, seniority, mustHaveSkills[], niceToHaveSkills[], responsibilities[], keywords[] },
  "grounding": [ { requirement, evidenceSnippets[], confidence, gapNote? } ]
}`;
