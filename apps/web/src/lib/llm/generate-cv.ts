import OpenAI from 'openai';
import {
  tailoredCvOutputSchema,
  type TailoredCvOutput,
} from '@application-genie/shared';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const SYSTEM_PROMPT = `You are an expert CV/resume writer. Your task is to generate a tailored CV based on a reference CV and a job description.

RULES:
- Keep factuality: do NOT invent companies, degrees, or dates.
- You may rephrase, reorder, and emphasize existing material from the reference CV.
- If the job requires something not in the CV, highlight transferable experience — do NOT fabricate experience.
- Preserve a clean, ATS-friendly structure.
- Prefer 1 page unless the reference CV is clearly 2+ pages.
- Return ONLY valid JSON matching the exact schema specified.

OUTPUT SCHEMA (return ONLY this JSON, no markdown, no extra text):
{
  "matchScore": number (0-100),
  "targetRoleTitle": string,
  "summary": string (2-3 lines),
  "skills": string[] (curated, max 12),
  "experience": [
    {
      "company": string,
      "title": string,
      "dates": string,
      "bullets": string[] (3-5 bullets, rewritten for the job)
    }
  ],
  "projects": [
    { "name": string, "bullets": string[] }
  ],
  "education": [{ "name": string, "details": string }],
  "notesForUser": string[] (short warnings/choices for the user)
}`;

/**
 * Generate a tailored CV using OpenAI, validated against our Zod schema.
 */
export async function generateTailoredCv(
  referenceText: string,
  jobText: string,
  jobUrl?: string,
  pageTitle?: string
): Promise<TailoredCvOutput> {
  const userPrompt = `REFERENCE CV:
---
${referenceText}
---

JOB POSTING${pageTitle ? ` (${pageTitle})` : ''}${jobUrl ? `\nURL: ${jobUrl}` : ''}:
---
${jobText}
---

Generate a tailored CV for this job posting based on the reference CV. Return ONLY the JSON object.`;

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
