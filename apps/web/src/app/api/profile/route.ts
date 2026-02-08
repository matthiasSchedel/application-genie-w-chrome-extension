import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { userProfileUpdateSchema } from '@application-genie/shared';

/**
 * GET /api/profile — Fetch current user's profile (auto-creates if missing).
 */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Try to fetch existing profile
  let { data: profile } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('user_id', user.id)
    .single();

  // Auto-create if missing
  if (!profile) {
    const { data: newProfile, error: insertError } = await supabase
      .from('user_profiles')
      .insert({
        user_id: user.id,
        full_name: user.user_metadata?.full_name || null,
      })
      .select('*')
      .single();

    if (insertError) {
      console.error('Profile auto-create error:', insertError);
      return NextResponse.json(
        { error: 'Failed to create profile' },
        { status: 500 }
      );
    }
    profile = newProfile;
  }

  return NextResponse.json({ profile });
}

/**
 * PUT /api/profile — Update current user's profile fields.
 */
export async function PUT(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const parsed = userProfileUpdateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid profile data', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  // Upsert: update if exists, insert if not
  const { data: existing } = await supabase
    .from('user_profiles')
    .select('id')
    .eq('user_id', user.id)
    .single();

  if (existing) {
    const { data: updated, error } = await supabase
      .from('user_profiles')
      .update(parsed.data)
      .eq('user_id', user.id)
      .select('*')
      .single();

    if (error) {
      console.error('Profile update error:', error);
      return NextResponse.json(
        { error: 'Failed to update profile' },
        { status: 500 }
      );
    }
    return NextResponse.json({ profile: updated });
  } else {
    const { data: created, error } = await supabase
      .from('user_profiles')
      .insert({
        user_id: user.id,
        ...parsed.data,
      })
      .select('*')
      .single();

    if (error) {
      console.error('Profile create error:', error);
      return NextResponse.json(
        { error: 'Failed to create profile' },
        { status: 500 }
      );
    }
    return NextResponse.json({ profile: created });
  }
}
