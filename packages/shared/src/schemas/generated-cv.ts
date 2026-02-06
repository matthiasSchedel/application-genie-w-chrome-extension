import { z } from 'zod';

/**
 * Schema for the LLM output when generating a tailored CV.
 * This is the strict JSON structure the LLM must return.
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
  created_at: z.string().datetime(),
});

export const generatedCvInsertSchema = generatedCvSchema.omit({
  id: true,
  created_at: true,
});

export type GeneratedCv = z.infer<typeof generatedCvSchema>;
export type GeneratedCvInsert = z.infer<typeof generatedCvInsertSchema>;
