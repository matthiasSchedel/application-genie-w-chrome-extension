import { z } from 'zod';

/**
 * Structured extraction of job requirements from a posting.
 */
export const jobRequirementsSchema = z.object({
  roleTitle: z.string(),
  seniority: z.string(),
  mustHaveSkills: z.array(z.string()),
  niceToHaveSkills: z.array(z.string()),
  responsibilities: z.array(z.string()),
  keywords: z.array(z.string()),
});

/**
 * A single grounding entry mapping a requirement to evidence in the reference CV.
 */
export const groundingEntrySchema = z.object({
  requirement: z.string(),
  evidenceSnippets: z.array(z.string()),
  confidence: z.number().min(0).max(1),
  gapNote: z.string().optional(),
});

/**
 * Combined output from LLM Call 1: requirements + grounding map.
 */
export const requirementsAndGroundingSchema = z.object({
  requirements: jobRequirementsSchema,
  grounding: z.array(groundingEntrySchema),
});

export type JobRequirements = z.infer<typeof jobRequirementsSchema>;
export type GroundingEntry = z.infer<typeof groundingEntrySchema>;
export type RequirementsAndGrounding = z.infer<typeof requirementsAndGroundingSchema>;
