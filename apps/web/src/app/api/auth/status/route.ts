import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({
        authenticated: false,
        hasReferenceCv: false,
      });
    }

    // Check if user has a reference CV
    const { data: cv } = await supabase
      .from('cvs')
      .select('id')
      .eq('user_id', user.id)
      .single();

    // Fetch user plan
    const { data: planRow } = await supabase
      .from('user_plan')
      .select('plan')
      .eq('user_id', user.id)
      .single();

    return NextResponse.json({
      authenticated: true,
      hasReferenceCv: !!cv,
      plan: (planRow?.plan as string) || 'FREE',
      user: {
        id: user.id,
        email: user.email,
      },
    });
  } catch (error) {
    console.error('Auth status error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
