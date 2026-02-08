import { z } from 'zod';

export const TEMPLATE_NAMES = ['DEFAULT_MODERN', 'COMPACT_PRO'] as const;
export type TemplateName = (typeof TEMPLATE_NAMES)[number];

export const profileLinkSchema = z.object({
  label: z.string(),
  url: z.string(),
});

// ---------------------------------------------------------------------------
// Optimization Preferences
// ---------------------------------------------------------------------------

export const PRIMARY_GOALS = [
  'cash',
  'growth',
  'learning',
  'stability',
  'impact',
  'flexibility',
] as const;

export const RISK_TOLERANCES = ['low', 'medium', 'high'] as const;
export const ROLE_ORIENTATIONS = ['ic', 'leadership', 'hybrid'] as const;
export const TIME_HORIZONS = ['now', '3mo', '6mo', '12mo+'] as const;
export const TRAVEL_OPTIONS = ['none', 'some', 'often'] as const;
export const COMPANY_STAGES = [
  'startup',
  'scaleup',
  'enterprise',
  'no_preference',
] as const;
export const LOCATION_CONSTRAINTS = [
  'anywhere',
  'eu',
  'germany',
  'city_specific',
] as const;

export const workStyleSchema = z.object({
  remote: z.boolean().default(true),
  hybrid: z.boolean().default(true),
  onsite: z.boolean().default(false),
  travel: z.enum(TRAVEL_OPTIONS).default('none'),
});

export const compensationPreferenceSchema = z.object({
  cash: z.boolean().default(true),
  equity: z.boolean().default(false),
  bonus: z.boolean().default(false),
});

export const optimizationPrefsSchema = z.object({
  primaryGoal: z.enum(PRIMARY_GOALS),
  secondaryGoals: z.array(z.enum(PRIMARY_GOALS)).default([]),
  riskTolerance: z.enum(RISK_TOLERANCES).default('medium'),
  roleOrientation: z.enum(ROLE_ORIENTATIONS).default('hybrid'),
  timeHorizon: z.enum(TIME_HORIZONS).default('6mo'),
  workStyle: workStyleSchema.default({}),
  companyStage: z.enum(COMPANY_STAGES).default('no_preference'),
  compensationPreference: compensationPreferenceSchema.default({}),
  locationConstraint: z.enum(LOCATION_CONSTRAINTS).default('anywhere'),
  industryPreferences: z.array(z.string()).default([]),
});

export type OptimizationPrefs = z.infer<typeof optimizationPrefsSchema>;

/**
 * Schema for partial updates to optimization prefs (all fields optional).
 */
export const optimizationPrefsUpdateSchema = optimizationPrefsSchema.partial();
export type OptimizationPrefsUpdate = z.infer<
  typeof optimizationPrefsUpdateSchema
>;

// ---------------------------------------------------------------------------
// User Profile
// ---------------------------------------------------------------------------

/**
 * Schema for user_profiles records stored in the database.
 */
export const userProfileSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  full_name: z.string().nullable(),
  phone: z.string().nullable(),
  location: z.string().nullable(),
  profile_image_url: z.string().nullable(),
  links: z.array(profileLinkSchema).default([]),
  preferred_template: z.enum(TEMPLATE_NAMES).default('DEFAULT_MODERN'),
  user_context: z.string().nullable(),
  optimization_prefs: optimizationPrefsSchema.nullable().default(null),
  created_at: z.string().datetime().optional(),
  updated_at: z.string().datetime().optional(),
});

/**
 * Schema for creating/updating a user profile (client-facing fields only).
 */
export const userProfileUpdateSchema = z.object({
  full_name: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  profile_image_url: z.string().nullable().optional(),
  links: z.array(profileLinkSchema).optional(),
  preferred_template: z.enum(TEMPLATE_NAMES).optional(),
  user_context: z.string().nullable().optional(),
  optimization_prefs: optimizationPrefsSchema.nullable().optional(),
});

export type UserProfile = z.infer<typeof userProfileSchema>;
export type UserProfileUpdate = z.infer<typeof userProfileUpdateSchema>;
export type ProfileLink = z.infer<typeof profileLinkSchema>;
