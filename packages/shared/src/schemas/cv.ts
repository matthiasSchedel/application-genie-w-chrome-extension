import { z } from 'zod';

/**
 * Schema for CV records stored in the database.
 * Matches the `cvs` table structure.
 */
export const cvSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  file_path: z.string(),
  extracted_text: z.string().nullable(),
  created_at: z.string().datetime(),
});

/**
 * Schema for creating a new CV (without auto-generated fields).
 */
export const cvInsertSchema = cvSchema.omit({
  id: true,
  created_at: true,
});

/**
 * Schema for updating a CV.
 */
export const cvUpdateSchema = cvSchema.partial().required({ id: true });

/**
 * TypeScript types derived from Zod schemas.
 */
export type CV = z.infer<typeof cvSchema>;
export type CVInsert = z.infer<typeof cvInsertSchema>;
export type CVUpdate = z.infer<typeof cvUpdateSchema>;
