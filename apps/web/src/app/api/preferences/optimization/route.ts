import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import {
  optimizationPrefsSchema,
  optimizationPrefsUpdateSchema,
  type OptimizationPrefs,
} from '@application-genie/shared';

// ---------------------------------------------------------------------------
// Default prefs returned when user has none saved
// ---------------------------------------------------------------------------

const DEFAULT_PREFS: OptimizationPrefs = {
  primaryGoal: 'growth',
  secondaryGoals: [],
  riskTolerance: 'medium',
  roleOrientation: 'hybrid',
  timeHorizon: '6mo',
  workStyle: { remote: true, hybrid: true, onsite: false, travel: 'none' },
  companyStage: 'no_preference',
  compensationPreference: { cash: true, equity: false, bonus: false },
  locationConstraint: 'anywhere',
  industryPreferences: [],
};

/**
 * GET /api/preferences/optimization
 * Returns current optimization_prefs or defaults.
 */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('optimization_prefs')
    .eq('user_id', user.id)
    .single();

  const raw = profile?.optimization_prefs;

  // Validate stored data; fall back to defaults if missing/invalid
  const parsed = optimizationPrefsSchema.safeParse(raw);
  const prefs = parsed.success ? parsed.data : DEFAULT_PREFS;
  const isSet = parsed.success && raw !== null;

  return NextResponse.json({ prefs, isSet });
}

/**
 * POST /api/preferences/optimization
 * Accepts partial updates, merges with existing prefs, and stores.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const parsed = optimizationPrefsUpdateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid preferences data', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  // Fetch existing prefs to merge
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('optimization_prefs')
    .eq('user_id', user.id)
    .single();

  const existing =
    (profile?.optimization_prefs as Partial<OptimizationPrefs>) || {};

  // Merge: incoming overwrites existing fields
  const merged = { ...DEFAULT_PREFS, ...existing, ...parsed.data };

  // Validate merged result
  const validated = optimizationPrefsSchema.safeParse(merged);
  if (!validated.success) {
    return NextResponse.json(
      { error: 'Merged preferences invalid', details: validated.error.flatten() },
      { status: 400 }
    );
  }

  // Store
  const { error: updateError } = await supabase
    .from('user_profiles')
    .update({ optimization_prefs: validated.data })
    .eq('user_id', user.id);

  if (updateError) {
    console.error('Optimization prefs update error:', updateError);
    return NextResponse.json(
      { error: 'Failed to save preferences' },
      { status: 500 }
    );
  }

  return NextResponse.json({ prefs: validated.data, saved: true });
}
