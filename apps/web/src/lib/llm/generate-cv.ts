import OpenAI from 'openai';
import {
  tailoredCvOutputSchema,
  type TailoredCvOutput,
  type RequirementsAndGrounding,
} from '@application-genie/shared';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const SYSTEM_PROMPT = `You are an expert CV/resume writer. Your task is to generate a tailored CV based on a reference CV and a job description.

You are also provided with a GROUNDING MAP that maps each job requirement to evidence from the reference CV.
Use this grounding map to:
- Prioritize and emphasize experience that matches high-confidence requirements
- Never fabricate experience — only use what appears in the reference CV
- For gaps (low confidence), highlight transferable experience instead

RULES:
- Keep factuality: do NOT invent companies, degrees, or dates.
- You may rephrase, reorder, and emphasize existing material from the reference CV.
- If the job requires something not in the CV, highlight transferable experience — do NOT fabricate experience.
- Preserve a clean, ATS-friendly structure.
- Prefer 1 page unless the reference CV is clearly 2+ pages.
- Return ONLY valid JSON matching the exact schema specified.
- Do NOT include a matchScore — this is computed separately.

OUTPUT SCHEMA (return ONLY this JSON, no markdown, no extra text):
{
  "targetRoleTitle": string,
  "summary": string (2-3 lines professional summary),
  "skills": string[] (curated, max 12 — most relevant for this job),
  "skillCategories": [
    { "category": string, "skills": string[] }
  ] (optional — group skills by category if the CV has enough depth),
  "experience": [
    {
      "company": string,
      "title": string,
      "dates": string,
      "bullets": string[] (3-5 bullets, rewritten to emphasize job relevance)
    }
  ],
  "projects": [
    { "name": string, "bullets": string[] }
  ],
  "education": [{ "name": string, "details": string }],
  "notesForUser": string[] (short warnings/suggestions for the user)
}`;

/**
 * LLM Call 2: Generate a tailored CV using the grounding map for evidence-based generation.
 */
export async function generateTailoredCv(
  referenceText: string,
  jobText: string,
  jobUrl?: string,
  pageTitle?: string,
  grounding?: RequirementsAndGrounding,
  userContext?: string,
  candidateKnowledge?: string,
  guidanceSection?: string
): Promise<TailoredCvOutput> {
  let groundingSection = '';
  if (grounding) {
    groundingSection = `\n\nGROUNDING MAP (requirement -> evidence from reference CV):
---
${JSON.stringify(grounding, null, 2)}
---`;
  }

  let contextSection = '';
  if (userContext) {
    contextSection = `\n\nCANDIDATE POSITIONING CONTEXT (use to guide emphasis and framing):
---
${userContext}
---`;
  }

  let knowledgeSection = '';
  if (candidateKnowledge) {
    knowledgeSection = `\n\nCANDIDATE KNOWLEDGE (answers from onboarding — use to understand the candidate better):
---
${candidateKnowledge}
---`;
  }

  let guidanceSectionStr = '';
  if (guidanceSection) {
    guidanceSectionStr = `\n\nJOB-SPECIFIC GUIDANCE (candidate's preferences — apply these to tailor the CV):
---
${guidanceSection}
---`;
  }

  const userPrompt = `REFERENCE CV:
---
${referenceText}
---

JOB POSTING${pageTitle ? ` (${pageTitle})` : ''}${jobUrl ? `\nURL: ${jobUrl}` : ''}:
---
${jobText}
---${groundingSection}${contextSection}${knowledgeSection}${guidanceSectionStr}

Generate a tailored CV for this job posting based on the reference CV. Use the grounding map to anchor your output in real evidence. Return ONLY the JSON object.`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.4,
    response_format: { type: 'json_object' },
  });

  const raw = response.choices[0]?.message?.content;
  if (!raw) {
    throw new Error('No response from LLM');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('LLM returned invalid JSON');
  }

  // The LLM no longer provides matchScore — set a placeholder of 0 which will
  // be overwritten by the deterministic scoring step.
  if (typeof parsed === 'object' && parsed !== null && !('matchScore' in parsed)) {
    (parsed as Record<string, unknown>).matchScore = 0;
  }

  // Validate against strict schema
  const result = tailoredCvOutputSchema.safeParse(parsed);
  if (!result.success) {
    console.error('LLM output validation errors:', result.error.flatten());
    throw new Error(
      `LLM output does not match schema: ${result.error.issues.map((i) => i.message).join(', ')}`
    );
  }

  return result.data;
}
