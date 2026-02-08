import { z } from 'zod';

export const PLAN_NAMES = ['FREE', 'STANDARD', 'PREMIUM'] as const;
export type PlanName = (typeof PLAN_NAMES)[number];

export const planSchema = z.enum(PLAN_NAMES);

export const userPlanSchema = z.object({
  user_id: z.string().uuid(),
  plan: planSchema.default('FREE'),
  updated_at: z.string().datetime().optional(),
});

export const userPlanUpdateSchema = z.object({
  plan: planSchema,
});

export type UserPlan = z.infer<typeof userPlanSchema>;
export type UserPlanUpdate = z.infer<typeof userPlanUpdateSchema>;
