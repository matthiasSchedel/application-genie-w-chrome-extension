import OpenAI from 'openai';
import {
  optimizationStrategySchema,
  OPTIMIZATION_STRATEGY_PROMPT,
  type RequirementsAndGrounding,
  type OptimizationStrategy,
} from '@application-genie/shared';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * LLM Call 2 (Phase 3): Generate optimization strategy from requirements + grounding.
 */
export async function generateOptimizationStrategy(
  grounding: RequirementsAndGrounding,
  referenceText: string
): Promise<OptimizationStrategy> {
  const userPrompt = `REQUIREMENTS & GROUNDING MAP:
---
${JSON.stringify(grounding, null, 2)}
---

REFERENCE CV (for context on the candidate's background):
---
${referenceText}
---

Based on the requirements and grounding analysis, produce a comprehensive optimization strategy for tailoring this candidate's CV. Return ONLY the JSON object.`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: OPTIMIZATION_STRATEGY_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.2,
    response_format: { type: 'json_object' },
  });

  const raw = response.choices[0]?.message?.content;
  if (!raw) {
    throw new Error('No response from LLM (optimization strategy)');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('LLM returned invalid JSON (optimization strategy)');
  }

  const result = optimizationStrategySchema.safeParse(parsed);
  if (!result.success) {
    console.error(
      'Optimization strategy validation errors:',
      result.error.flatten()
    );
    throw new Error(
      `Optimization strategy schema mismatch: ${result.error.issues.map((i) => i.message).join(', ')}`
    );
  }

  return result.data;
}
