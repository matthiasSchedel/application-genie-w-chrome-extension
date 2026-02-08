import OpenAI from 'openai';
import {
  requirementsAndGroundingSchema,
  REQUIREMENTS_AND_GROUNDING_PROMPT,
  type RequirementsAndGrounding,
} from '@application-genie/shared';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * LLM Call 1: Extract structured job requirements and ground them against the reference CV.
 */
export async function extractRequirementsAndGrounding(
  referenceText: string,
  jobText: string,
  pageTitle?: string
): Promise<RequirementsAndGrounding> {
  const userPrompt = `REFERENCE CV:
---
${referenceText}
---

JOB POSTING${pageTitle ? ` (${pageTitle})` : ''}:
---
${jobText}
---

Extract the structured requirements from the job posting and ground each one against the reference CV. Return ONLY the JSON object.`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: REQUIREMENTS_AND_GROUNDING_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.2,
    response_format: { type: 'json_object' },
  });

  const raw = response.choices[0]?.message?.content;
  if (!raw) {
    throw new Error('No response from LLM (requirements extraction)');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('LLM returned invalid JSON (requirements extraction)');
  }

  const result = requirementsAndGroundingSchema.safeParse(parsed);
  if (!result.success) {
    console.error(
      'Requirements extraction validation errors:',
      result.error.flatten()
    );
    throw new Error(
      `Requirements extraction schema mismatch: ${result.error.issues.map((i) => i.message).join(', ')}`
    );
  }

  return result.data;
}
