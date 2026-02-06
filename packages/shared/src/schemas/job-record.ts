import { z } from 'zod';

/**
 * Schema for job record data stored in the database.
 * Matches the `job_records` table structure.
 */
export const jobRecordSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  url: z.string().url(),
  url_hash: z.string(),
  page_title: z.string().nullable(),
  domain: z.string(),
  job_text: z.string().nullable(),
  result_json: z.record(z.unknown()).nullable(),
  created_at: z.string().datetime(),
});

/**
 * Schema for creating a new job record (without auto-generated fields).
 */
export const jobRecordInsertSchema = jobRecordSchema.omit({
  id: true,
  created_at: true,
});

/**
 * Schema for updating a job record.
 */
export const jobRecordUpdateSchema = jobRecordSchema
  .partial()
  .required({ id: true });

/**
 * TypeScript types derived from Zod schemas.
 */
export type JobRecord = z.infer<typeof jobRecordSchema>;
export type JobRecordInsert = z.infer<typeof jobRecordInsertSchema>;
export type JobRecordUpdate = z.infer<typeof jobRecordUpdateSchema>;
