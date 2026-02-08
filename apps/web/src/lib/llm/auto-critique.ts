import OpenAI from 'openai';
import {
  autoCritiqueResponseSchema,
  AUTO_CRITIQUE_PROMPT,
  type AutoCritiqueResponse,
  type TailoredCvOutput,
  type RefinementFeedback,
  type FlaggedBullet,
} from '@application-genie/shared';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// ─── Weak phrase patterns ─────────────────────────────────
const WEAK_PHRASES = [
  'responsible for',
  'helped with',
  'worked on',
  'assisted in',
  'participated in',
  'involved in',
  'was responsible',
  'tasked with',
];

const NUMBER_REGEX = /\d+/;

/**
 * Deterministic bullet quality checks.
 * These run independently of the LLM critique and produce CRITICAL/WARNING flags.
 */
export function runDeterministicChecks(
  document: TailoredCvOutput
): { feedback: RefinementFeedback[]; flaggedBullets: FlaggedBullet[] } {
  const feedback: RefinementFeedback[] = [];
  const flaggedBullets: FlaggedBullet[] = [];

  for (let expIdx = 0; expIdx < document.experience.length; expIdx++) {
    const exp = document.experience[expIdx];
    for (let bulletIdx = 0; bulletIdx < exp.bullets.length; bulletIdx++) {
      const bullet = exp.bullets[bulletIdx];

      // Check: bullet without a number -> CRITICAL
      if (!NUMBER_REGEX.test(bullet)) {
        const entry: RefinementFeedback = {
          section: 'experience',
          index: expIdx,
          issue: `Bullet "${bullet.slice(0, 60)}..." lacks quantification (no numbers/metrics).`,
          severity: 'CRITICAL',
          suggestion:
            'Add a specific metric, percentage, or number to quantify the impact.',
        };
        feedback.push(entry);
        flaggedBullets.push({
          experienceIndex: expIdx,
          bulletIndex: bulletIdx,
          bullet,
          issue: 'Missing quantification',
          severity: 'CRITICAL',
        });
      }

      // Check: bullet starting with weak phrase -> WARNING
      const lowerBullet = bullet.toLowerCase().trimStart();
      const weakMatch = WEAK_PHRASES.find((phrase) =>
        lowerBullet.startsWith(phrase)
      );
      if (weakMatch) {
        const entry: RefinementFeedback = {
          section: 'experience',
          index: expIdx,
          issue: `Bullet starts with weak phrase "${weakMatch}": "${bullet.slice(0, 60)}..."`,
          severity: 'WARNING',
          suggestion:
            'Replace with a strong action verb (Led, Architected, Developed, Implemented, Optimized, etc.)',
        };
        feedback.push(entry);
        flaggedBullets.push({
          experienceIndex: expIdx,
          bulletIndex: bulletIdx,
          bullet,
          issue: `Starts with weak phrase: "${weakMatch}"`,
          severity: 'WARNING',
        });
      }
    }
  }

  // Also check project bullets
  for (let projIdx = 0; projIdx < document.projects.length; projIdx++) {
    const proj = document.projects[projIdx];
    for (let bulletIdx = 0; bulletIdx < proj.bullets.length; bulletIdx++) {
      const bullet = proj.bullets[bulletIdx];

      if (!NUMBER_REGEX.test(bullet)) {
        feedback.push({
          section: 'projects',
          index: projIdx,
          issue: `Project bullet "${bullet.slice(0, 60)}..." lacks quantification.`,
          severity: 'WARNING',
          suggestion:
            'Add a metric or number to quantify the project impact.',
        });
      }
    }
  }

  return { feedback, flaggedBullets };
}

/**
 * LLM-based auto-critique (Phase 5).
 * Evaluates the generated document JSON and returns quality feedback.
 */
export async function autoCritique(
  document: TailoredCvOutput
): Promise<AutoCritiqueResponse> {
  const userPrompt = `CV DOCUMENT TO REVIEW:
---
${JSON.stringify(document, null, 2)}
---

Critically evaluate this CV document. Check every bullet for quantification and action verbs. Return ONLY the JSON object.`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: AUTO_CRITIQUE_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.2,
    response_format: { type: 'json_object' },
  });

  const raw = response.choices[0]?.message?.content;
  if (!raw) {
    throw new Error('No response from LLM (auto-critique)');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('LLM returned invalid JSON (auto-critique)');
  }

  const result = autoCritiqueResponseSchema.safeParse(parsed);
  if (!result.success) {
    console.error('Auto-critique validation errors:', result.error.flatten());
    // Fallback: return a neutral score so pipeline continues
    return {
      overallQualityScore: 7,
      feedback: [],
    };
  }

  return result.data;
}

/**
 * Combined critique: runs both deterministic checks and LLM critique,
 * merges feedback, and returns the worst quality score.
 */
export async function fullCritique(
  document: TailoredCvOutput
): Promise<{
  overallQualityScore: number;
  feedback: RefinementFeedback[];
  flaggedBullets: FlaggedBullet[];
}> {
  // Run deterministic checks and LLM critique in parallel
  const [deterministicResult, llmResult] = await Promise.all([
    Promise.resolve(runDeterministicChecks(document)),
    autoCritique(document),
  ]);

  // Merge feedback
  const allFeedback = [...deterministicResult.feedback, ...llmResult.feedback];

  // Use the lower score if deterministic checks found critical issues
  const hasCritical = deterministicResult.feedback.some(
    (f) => f.severity === 'CRITICAL'
  );
  const qualityScore = hasCritical
    ? Math.min(llmResult.overallQualityScore, 6)
    : llmResult.overallQualityScore;

  return {
    overallQualityScore: qualityScore,
    feedback: allFeedback,
    flaggedBullets: deterministicResult.flaggedBullets,
  };
}
