import OpenAI from 'openai';
import {
  tailoredCvOutputSchema,
  DOCUMENT_SECTIONS_PROMPT,
  type TailoredCvOutput,
  type RequirementsAndGrounding,
  type OptimizationStrategy,
} from '@application-genie/shared';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * LLM Call 3 (Phase 4): Generate document sections JSON using optimization strategy.
 *
 * This replaces the old generateTailoredCv function, with the key differences:
 * - Uses the optimization strategy to guide bullet rewrites
 * - Enforces "Quantify Everything" and "Action verb first" rules in the prompt
 * - Takes optimization as a required input
 */
export async function generateDocument(
  referenceText: string,
  jobText: string,
  grounding: RequirementsAndGrounding,
  optimization: OptimizationStrategy,
  jobUrl?: string,
  pageTitle?: string,
  userContext?: string,
  candidateKnowledge?: string,
  guidanceSection?: string
): Promise<TailoredCvOutput> {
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
---

GROUNDING MAP (requirement -> evidence from reference CV):
---
${JSON.stringify(grounding, null, 2)}
---

OPTIMIZATION STRATEGY (follow this to guide your writing):
---
${JSON.stringify(optimization, null, 2)}
---${contextSection}${knowledgeSection}${guidanceSectionStr}

Generate a tailored CV document following the optimization strategy. Every bullet MUST contain a quantifiable metric and start with an action verb. Return ONLY the JSON object.`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: DOCUMENT_SECTIONS_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.4,
    response_format: { type: 'json_object' },
  });

  const raw = response.choices[0]?.message?.content;
  if (!raw) {
    throw new Error('No response from LLM (document generation)');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('LLM returned invalid JSON (document generation)');
  }

  // The LLM no longer provides matchScore — set a placeholder of 0 which will
  // be overwritten by the deterministic scoring step.
  if (typeof parsed === 'object' && parsed !== null && !('matchScore' in parsed)) {
    (parsed as Record<string, unknown>).matchScore = 0;
  }

  // Validate against strict schema
  const result = tailoredCvOutputSchema.safeParse(parsed);
  if (!result.success) {
    console.error('Document generation validation errors:', result.error.flatten());
    throw new Error(
      `Document generation schema mismatch: ${result.error.issues.map((i) => i.message).join(', ')}`
    );
  }

  return result.data;
}
