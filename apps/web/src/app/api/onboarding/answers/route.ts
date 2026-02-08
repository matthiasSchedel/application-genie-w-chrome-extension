import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { getMicroQuestionById } from '@application-genie/shared';
import { computeOnboardingStatus } from '@/lib/onboarding-status';

interface AnswerPayload {
  questionId: string;
  answer: string | string[];
}

/**
 * POST /api/onboarding/answers
 *
 * Persists micro-question answers:
 *   1. Appends structured lines to user_profiles.user_context
 *   2. Inserts rows into user_knowledge
 *   3. Re-computes and returns the new completeness score + delta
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
    const answers: AnswerPayload[] = body?.answers;

    if (!Array.isArray(answers) || answers.length === 0) {
      return NextResponse.json(
        { error: 'answers array is required and must not be empty' },
        { status: 400 }
      );
    }

    // Validate all question IDs first
    const patches: string[] = [];
    const knowledgeRows: { user_id: string; question: string; answer: string; category: string }[] = [];

    for (const entry of answers) {
      const question = getMicroQuestionById(entry.questionId);
      if (!question) {
        return NextResponse.json(
          { error: `Unknown question id: ${entry.questionId}` },
          { status: 400 }
        );
      }

      // Skip empty answers
      const answerValue = Array.isArray(entry.answer)
        ? entry.answer.filter((a) => a.trim().length > 0)
        : entry.answer.trim();

      if (
        (Array.isArray(answerValue) && answerValue.length === 0) ||
        (!Array.isArray(answerValue) && answerValue.length === 0)
      ) {
        continue; // skipped question
      }

      const result = question.applyAnswer(answerValue);
      patches.push(result.userContextAppend);

      const serialisedAnswer = Array.isArray(answerValue)
        ? answerValue.join(', ')
        : answerValue;

      knowledgeRows.push({
        user_id: user.id,
        question: question.prompt,
        answer: serialisedAnswer,
        category: question.dimension,
      });
    }

    if (patches.length === 0) {
      return NextResponse.json({
        success: true,
        savedCount: 0,
        newScore: 0,
        scoreDelta: 0,
      });
    }

    // --- Read current score for delta calc ---
    const oldStatus = await computeOnboardingStatus(supabase, user.id);
    const oldScore = oldStatus.completenessScore;

    // --- Read-modify-write user_context ---
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('user_context')
      .eq('user_id', user.id)
      .maybeSingle();

    const existingContext = ((profile?.user_context as string) || '').trim();
    const separator = existingContext.length > 0 ? '\n' : '';
    const newContext = existingContext + separator + patches.join('\n');

    // Upsert profile with updated user_context
    const { data: existingProfile } = await supabase
      .from('user_profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (existingProfile) {
      const { error: updateErr } = await supabase
        .from('user_profiles')
        .update({ user_context: newContext })
        .eq('user_id', user.id);

      if (updateErr) {
        console.error('user_context update error:', updateErr);
        return NextResponse.json(
          { error: 'Failed to update user context' },
          { status: 500 }
        );
      }
    } else {
      const { error: insertErr } = await supabase
        .from('user_profiles')
        .insert({ user_id: user.id, user_context: newContext });

      if (insertErr) {
        console.error('user_profiles insert error:', insertErr);
        return NextResponse.json(
          { error: 'Failed to create user profile' },
          { status: 500 }
        );
      }
    }

    // --- Insert into user_knowledge ---
    if (knowledgeRows.length > 0) {
      const { error: knowledgeErr } = await supabase
        .from('user_knowledge')
        .insert(knowledgeRows);

      if (knowledgeErr) {
        console.error('user_knowledge insert error:', knowledgeErr);
        // Non-fatal: context was already saved
      }
    }

    // --- Recompute score ---
    const newStatus = await computeOnboardingStatus(supabase, user.id);

    return NextResponse.json({
      success: true,
      savedCount: patches.length,
      newScore: newStatus.completenessScore,
      scoreDelta: newStatus.completenessScore - oldScore,
    });
  } catch (error) {
    console.error('Onboarding answers error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}
