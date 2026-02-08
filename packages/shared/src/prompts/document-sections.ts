/**
 * Phase 4 — Document Sections JSON Generation
 *
 * Replaces the old generate-cv prompt. Takes reference CV, grounding map, and
 * optimization strategy to produce a structured CV document.
 *
 * Enforces quality rules:
 * - "Quantify Everything": every bullet must contain a metric/number
 * - "Action verb first": bullets start with strong action verbs
 */

export const DOCUMENT_SECTIONS_PROMPT = `You are an expert CV/resume writer. Your task is to generate a tailored CV based on a reference CV, a grounding map, and an optimization strategy.

You are provided with:
1. REFERENCE CV — the candidate's current CV text
2. JOB POSTING — the target job description
3. GROUNDING MAP — each job requirement mapped to evidence from the reference CV
4. OPTIMIZATION STRATEGY — strategic guidance on how to position the candidate

Use the optimization strategy to guide your writing:
- Follow the bulletRewriteStrategy for each experience entry
- Use the positioningNarrative to craft the summary
- Emphasize strengths and bridge gaps as directed
- Apply the title adjustment if suggested

CRITICAL QUALITY RULES:
1. QUANTIFY EVERYTHING: Every bullet point MUST contain at least one metric, number, percentage, or quantifiable result.
   - Good: "Reduced deployment time by 60% through CI/CD pipeline automation"
   - Bad: "Improved deployment processes"
2. ACTION VERB FIRST: Every bullet point MUST start with a strong action verb.
   - Good: "Architected microservices platform serving 2M+ requests/day"
   - Bad: "Was responsible for the microservices platform"
   - Weak verbs to AVOID: "Responsible for", "Helped with", "Worked on", "Assisted in", "Participated in", "Involved in"
3. FACTUALITY: Do NOT invent companies, degrees, dates, or metrics not present in the reference CV.
   - If a metric is not in the reference CV, use bridging language with transferable context.
   - You may rephrase and emphasize, but do not fabricate.

OUTPUT SCHEMA (return ONLY this JSON, no markdown, no extra text):
{
  "targetRoleTitle": string,
  "summary": string (2-3 lines professional summary, following the openingStrategy),
  "skills": string[] (curated, max 12 — prioritize techStackHighlight),
  "skillCategories": [
    { "category": string, "skills": string[] }
  ] (optional — group skills by category if enough depth),
  "experience": [
    {
      "company": string,
      "title": string,
      "dates": string,
      "bullets": string[] (3-5 bullets, MUST follow quality rules above)
    }
  ],
  "projects": [
    { "name": string, "bullets": string[] }
  ],
  "education": [{ "name": string, "details": string }],
  "notesForUser": string[] (short warnings/suggestions — mention any gaps that needed bridging)
}

REMEMBER:
- Do NOT include a matchScore — this is computed separately.
- Every single bullet MUST have a number/metric AND start with an action verb.
- Preserve ATS-friendly structure. Prefer 1 page unless the reference CV is clearly 2+ pages.`;
