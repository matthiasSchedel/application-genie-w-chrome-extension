import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

/**
 * GET /api/profile/completeness
 * Returns profile completeness flags for the current user.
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

    const { data: profile } = await supabase
      .from('user_profiles')
      .select('full_name, phone, location, links')
      .eq('user_id', user.id)
      .single();

    if (!profile) {
      return NextResponse.json({
        hasContact: false,
        hasAddress: false,
        hasProfileLink: false,
        isComplete: false,
      });
    }

    const hasContact = !!(profile.full_name && profile.phone);
    const hasAddress = !!profile.location;
    const links = (profile.links as { label: string; url: string }[]) || [];
    const hasProfileLink = links.length > 0;
    const isComplete = hasContact && hasAddress && hasProfileLink;

    return NextResponse.json({
      hasContact,
      hasAddress,
      hasProfileLink,
      isComplete,
    });
  } catch (error) {
    console.error('Profile completeness error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
