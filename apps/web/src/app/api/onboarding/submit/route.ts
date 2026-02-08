import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { onboardingSubmitSchema } from '@application-genie/shared';

/**
 * POST /api/onboarding/submit
 * Save onboarding answers to user_knowledge and mark question set as COMPLETED.
 */
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = onboardingSubmitSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid submission data', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { questionSetId, answers } = parsed.data;

    // Verify the question set belongs to this user and is PENDING
    const { data: qs, error: qsError } = await supabase
      .from('onboarding_question_sets')
      .select('id, status')
      .eq('id', questionSetId)
      .eq('user_id', user.id)
      .single();

    if (qsError || !qs) {
      return NextResponse.json(
        { error: 'Question set not found' },
        { status: 404 }
      );
    }

    if (qs.status === 'COMPLETED') {
      return NextResponse.json(
        { error: 'This onboarding has already been completed' },
        { status: 400 }
      );
    }

    // Delete any existing knowledge for this user (replace on re-onboarding)
    await supabase.from('user_knowledge').delete().eq('user_id', user.id);

    // Bulk insert answers into user_knowledge (only non-empty answers)
    const knowledgeRows = answers
      .filter((a) => a.answer.trim().length > 0)
      .map((a) => ({
        user_id: user.id,
        question: a.question,
        answer: a.answer.trim(),
        category: a.category,
      }));

    if (knowledgeRows.length > 0) {
      const { error: insertError } = await supabase
        .from('user_knowledge')
        .insert(knowledgeRows);

      if (insertError) {
        console.error('Knowledge insert error:', insertError);
        return NextResponse.json(
          { error: 'Failed to save answers' },
          { status: 500 }
        );
      }
    }

    // Mark question set as COMPLETED
    await supabase
      .from('onboarding_question_sets')
      .update({ status: 'COMPLETED' })
      .eq('id', questionSetId);

    return NextResponse.json({
      success: true,
      savedCount: knowledgeRows.length,
    });
  } catch (error) {
    console.error('Onboarding submit error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}
