import { z } from 'zod';
import { requirementsAndGroundingSchema } from './job-requirements';
import { optimizationStrategySchema, qualityChecksSchema } from './optimization';

/**
 * Contact info embedded in the tailored CV output for PDF rendering.
 */
export const contactInfoSchema = z.object({
  fullName: z.string().optional(),
  phone: z.string().optional(),
  location: z.string().optional(),
  email: z.string().optional(),
  links: z
    .array(z.object({ label: z.string(), url: z.string() }))
    .optional(),
  profileImageUrl: z.string().optional(),
});

/**
 * Schema for the LLM output when generating a tailored CV.
 * This is the strict JSON structure the LLM must return.
 *
 * Fields marked optional are backward-compatible extensions added in Part 4.
 */
export const tailoredCvOutputSchema = z.object({
  matchScore: z.number().min(0).max(100),
  targetRoleTitle: z.string(),
  summary: z.string(),
  skills: z.array(z.string()).max(12),
  experience: z.array(
    z.object({
      company: z.string(),
      title: z.string(),
      dates: z.string(),
      bullets: z.array(z.string()).min(1).max(5),
    })
  ),
  projects: z.array(
    z.object({
      name: z.string(),
      bullets: z.array(z.string()),
    })
  ),
  education: z.array(
    z.object({
      name: z.string(),
      details: z.string(),
    })
  ),
  notesForUser: z.array(z.string()),

  // --- Part 4 extensions (backward-compatible, all optional) ---
  /** Structured relevance artifacts from 2-step LLM flow */
  relevance: requirementsAndGroundingSchema.optional(),
  /** Contact info for PDF rendering (injected from user profile) */
  contactInfo: contactInfoSchema.optional(),
  /** Which template was used to render this CV */
  templateUsed: z.string().optional(),
  /** Categorized skills for richer templates */
  skillCategories: z
    .array(
      z.object({
        category: z.string(),
        skills: z.array(z.string()),
      })
    )
    .optional(),

  // --- Part 6 extensions (backward-compatible, all optional) ---
  /** Fit score 0-10 from optimization phase */
  fitScore: z.number().min(0).max(10).optional(),
  /** Full optimization strategy from Phase 3 */
  optimization: optimizationStrategySchema.optional(),
  /** Quality check results from Phase 5 auto-critique */
  qualityChecks: qualityChecksSchema.optional(),
  /** Pipeline version that generated this CV */
  pipelineVersion: z.string().optional(),
});

export type TailoredCvOutput = z.infer<typeof tailoredCvOutputSchema>;

/**
 * Schema for generated_cvs records stored in the database.
 * Matches the `generated_cvs` table structure.
 */
export const generatedCvSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  job_record_id: z.string().uuid(),
  file_path: z.string(),
  summary_json: tailoredCvOutputSchema.nullable(),
  /** Monotonic version number per job_record_id (1, 2, 3, ...) */
  version: z.number().int().min(1).default(1),
  created_at: z.string().datetime(),
});

export const generatedCvInsertSchema = generatedCvSchema.omit({
  id: true,
  created_at: true,
});

export type GeneratedCv = z.infer<typeof generatedCvSchema>;
export type GeneratedCvInsert = z.infer<typeof generatedCvInsertSchema>;
