import { z } from 'zod';

// ─── Optimization Strategy (Phase 3) ───────────────────────

export const bulletRewriteEntrySchema = z.object({
  company: z.string(),
  title: z.string(),
  strategy: z.string().describe('How to rewrite bullets for this role'),
  emphasisAreas: z.array(z.string()),
});

export const positioningNarrativeSchema = z.object({
  openingStrategy: z.string().describe('How to craft the professional summary'),
  titleAdjustment: z.string().optional().describe('Suggested title tweak for better fit'),
  techStackHighlight: z.array(z.string()).describe('Technologies to emphasize'),
});

export const salaryRecommendationSchema = z.object({
  rangeLow: z.number().optional(),
  rangeHigh: z.number().optional(),
  currency: z.string().optional(),
  reasoning: z.string(),
});

export const optimizationStrategySchema = z.object({
  fitScore: z.number().min(0).max(10),
  fitScoreRationale: z.string(),
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
  bridgeable: z.array(z.string()),
  dealbreakers: z.array(z.string()),
  bulletRewriteStrategy: z.array(bulletRewriteEntrySchema),
  positioningNarrative: positioningNarrativeSchema,
  salaryRecommendation: salaryRecommendationSchema.optional(),
});

export type OptimizationStrategy = z.infer<typeof optimizationStrategySchema>;

// ─── Refinement Feedback (Phase 5) ─────────────────────────

export const refinementSeveritySchema = z.enum(['CRITICAL', 'WARNING', 'INFO']);

export const refinementFeedbackSchema = z.object({
  section: z.string().describe('Which section of the CV, e.g. "experience", "summary"'),
  index: z.number().optional().describe('Index within section array, if applicable'),
  issue: z.string(),
  severity: refinementSeveritySchema,
  suggestion: z.string(),
});

export type RefinementFeedback = z.infer<typeof refinementFeedbackSchema>;

// ─── Quality Checks (stored summary of Phase 5) ────────────

export const flaggedBulletSchema = z.object({
  experienceIndex: z.number(),
  bulletIndex: z.number(),
  bullet: z.string(),
  issue: z.string(),
  severity: refinementSeveritySchema,
});

export type FlaggedBullet = z.infer<typeof flaggedBulletSchema>;

export const qualityChecksSchema = z.object({
  finalQualityScore: z.number().min(0).max(10),
  refinementIterations: z.number(),
  critiqueFeedback: z.array(refinementFeedbackSchema),
  flaggedBullets: z.array(flaggedBulletSchema),
});

export type QualityChecks = z.infer<typeof qualityChecksSchema>;

// ─── Auto-Critique LLM Response Schema ─────────────────────

export const autoCritiqueResponseSchema = z.object({
  overallQualityScore: z.number().min(0).max(10),
  feedback: z.array(refinementFeedbackSchema),
});

export type AutoCritiqueResponse = z.infer<typeof autoCritiqueResponseSchema>;
