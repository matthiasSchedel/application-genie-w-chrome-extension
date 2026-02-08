import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { userPlanUpdateSchema } from '@application-genie/shared';

/**
 * GET /api/plan — Fetch user's current plan (auto-create as FREE if missing).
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

    let { data: plan } = await supabase
      .from('user_plan')
      .select('*')
      .eq('user_id', user.id)
      .single();

    // Auto-create if missing
    if (!plan) {
      const { data: newPlan, error: insertError } = await supabase
        .from('user_plan')
        .insert({ user_id: user.id, plan: 'FREE' })
        .select('*')
        .single();

      if (insertError) {
        console.error('Plan auto-create error:', insertError);
        return NextResponse.json(
          { error: 'Failed to create plan' },
          { status: 500 }
        );
      }
      plan = newPlan;
    }

    return NextResponse.json({ plan });
  } catch (error) {
    console.error('Plan fetch error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/plan — Update user's plan (simulated, no payments).
 */
export async function PUT(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = userPlanUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid plan data', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    // Upsert plan
    const { data: existing } = await supabase
      .from('user_plan')
      .select('user_id')
      .eq('user_id', user.id)
      .single();

    if (existing) {
      const { data: updated, error } = await supabase
        .from('user_plan')
        .update({ plan: parsed.data.plan, updated_at: new Date().toISOString() })
        .eq('user_id', user.id)
        .select('*')
        .single();

      if (error) {
        console.error('Plan update error:', error);
        return NextResponse.json(
          { error: 'Failed to update plan' },
          { status: 500 }
        );
      }
      return NextResponse.json({ plan: updated });
    } else {
      const { data: created, error } = await supabase
        .from('user_plan')
        .insert({ user_id: user.id, plan: parsed.data.plan })
        .select('*')
        .single();

      if (error) {
        console.error('Plan create error:', error);
        return NextResponse.json(
          { error: 'Failed to create plan' },
          { status: 500 }
        );
      }
      return NextResponse.json({ plan: created });
    }
  } catch (error) {
    console.error('Plan update error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
