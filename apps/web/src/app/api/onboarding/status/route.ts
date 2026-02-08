import { createClient } from '@/lib/supabase/server';
import { computeOnboardingStatus } from '@/lib/onboarding-status';
import { NextResponse } from 'next/server';

/**
 * GET /api/onboarding/status
 *
 * Returns onboarding flags, completeness score (0-100),
 * and the single next-best-action for the authenticated user.
 */
export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const status = await computeOnboardingStatus(supabase, user.id);
    return NextResponse.json(status);
  } catch (error) {
    console.error('Onboarding status error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
