import OpenAI from 'openai';
import {
  tailoredCvOutputSchema,
  REFINEMENT_PROMPT,
  type TailoredCvOutput,
  type RefinementFeedback,
} from '@application-genie/shared';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * LLM Call 4 (Phase 5 Refinement): Apply critique feedback to improve the document.
 * Only called when quality score is below threshold.
 */
export async function refineDocument(
  document: TailoredCvOutput,
  feedback: RefinementFeedback[]
): Promise<TailoredCvOutput> {
  const userPrompt = `CURRENT CV DOCUMENT:
---
${JSON.stringify(document, null, 2)}
---

CRITIQUE FEEDBACK TO ADDRESS:
---
${JSON.stringify(feedback, null, 2)}
---

Apply all CRITICAL and WARNING feedback to improve the document. Return the COMPLETE corrected JSON document.`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: REFINEMENT_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.3,
    response_format: { type: 'json_object' },
  });

  const raw = response.choices[0]?.message?.content;
  if (!raw) {
    throw new Error('No response from LLM (refinement)');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('LLM returned invalid JSON (refinement)');
  }

  // Preserve matchScore placeholder
  if (typeof parsed === 'object' && parsed !== null && !('matchScore' in parsed)) {
    (parsed as Record<string, unknown>).matchScore = document.matchScore || 0;
  }

  const result = tailoredCvOutputSchema.safeParse(parsed);
  if (!result.success) {
    console.error('Refinement validation errors:', result.error.flatten());
    // If refinement fails validation, return original document rather than crashing
    console.warn('Refinement produced invalid output — using original document');
    return document;
  }

  return result.data;
}
