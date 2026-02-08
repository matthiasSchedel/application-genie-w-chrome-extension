import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';
import {
  MICRO_QUESTIONS,
  DIMENSION_MARKERS,
  JOB_KEYWORD_DIMENSION_MAP,
  microQuestionsToDTOs,
} from '@application-genie/shared';
import type { MicroQuestion } from '@application-genie/shared';

/**
 * GET /api/onboarding/questions?limit=3&jobRecordId=xxx
 *
 * Returns the highest-impact micro-questions based on which dimensions
 * are missing from the user's current user_context.
 *
 * When jobRecordId is provided, questions are prioritised by keywords
 * found in the job description text.
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const limitParam = request.nextUrl.searchParams.get('limit');
    const limit = Math.min(Math.max(parseInt(limitParam || '3', 10) || 3, 1), 6);
    const jobRecordId = request.nextUrl.searchParams.get('jobRecordId');

    // Fetch user_context to detect already-answered dimensions
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('user_context')
      .eq('user_id', user.id)
      .maybeSingle();

    const userContext = ((profile?.user_context as string) || '').trim();

    // Find which dimensions are NOT yet covered
    const missingQuestions = MICRO_QUESTIONS.filter((q) => {
      const marker = DIMENSION_MARKERS[q.dimension];
      return !marker || !userContext.includes(marker);
    });

    // If all dimensions are covered, return them all sorted by priority
    // (so user can re-answer); otherwise return only missing ones.
    let candidates = missingQuestions.length > 0 ? missingQuestions : [...MICRO_QUESTIONS];

    // ── Job-keyword prioritisation ──
    if (jobRecordId) {
      const { data: jobRecord } = await supabase
        .from('job_records')
        .select('job_text')
        .eq('id', jobRecordId)
        .maybeSingle();

      if (jobRecord?.job_text) {
        const jobTextLower = (jobRecord.job_text as string).toLowerCase();

        // Compute a relevance score per dimension based on keyword hits
        const dimensionScores: Record<string, number> = {};
        for (const [keyword, dimensions] of Object.entries(JOB_KEYWORD_DIMENSION_MAP)) {
          if (jobTextLower.includes(keyword.toLowerCase())) {
            for (const dim of dimensions) {
              dimensionScores[dim] = (dimensionScores[dim] || 0) + 1;
            }
          }
        }

        // Sort candidates: higher-scoring dimensions first
        candidates = [...candidates].sort((a, b) => {
          const scoreA = dimensionScores[a.dimension] || 0;
          const scoreB = dimensionScores[b.dimension] || 0;
          return scoreB - scoreA;
        });
      }
    }

    // Take up to `limit` questions
    const selected = candidates.slice(0, limit);

    return NextResponse.json({
      questions: microQuestionsToDTOs(selected),
    });
  } catch (error) {
    console.error('Onboarding questions error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
