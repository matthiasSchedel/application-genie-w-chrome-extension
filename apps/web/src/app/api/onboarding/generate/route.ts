import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import {
  onboardingQuestionsArraySchema,
  FIXED_GUIDANCE_QUESTIONS,
  type OnboardingQuestion,
} from '@application-genie/shared';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const SYSTEM_PROMPT = `You are an expert career coach. Based on the reference CV provided, generate 8-12 tailored onboarding questions to learn more about the candidate.

Focus questions on:
- Top skills and technical strengths
- Strongest achievements and impact stories
- Role preferences (type of work, team size, management vs IC)
- Domains and industries of interest
- Constraints (location, remote preference, languages, visa)

Each question must have:
- "question": the question text
- "category": one of "skills", "achievements", "role_preferences", "domains", "constraints"
- "placeholder": a helpful example answer (optional but recommended)

Return ONLY a JSON object with a single key "questions" containing the array. No markdown, no extra text.

Example format:
{
  "questions": [
    { "question": "What are your strongest technical skills?", "category": "skills", "placeholder": "e.g. TypeScript, React, Node.js, AWS..." }
  ]
}`;

/**
 * POST /api/onboarding/generate
 * Generate tailored onboarding questions from the user's reference CV.
 */
export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch reference CV
    const { data: cv } = await supabase
      .from('cvs')
      .select('extracted_text')
      .eq('user_id', user.id)
      .single();

    if (!cv?.extracted_text) {
      return NextResponse.json(
        { error: 'No reference CV found. Please upload one first.' },
        { status: 400 }
      );
    }

    // LLM call to generate questions
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: `REFERENCE CV:\n---\n${cv.extracted_text.slice(0, 10_000)}\n---\n\nGenerate 8-12 tailored onboarding questions for this candidate.`,
        },
      ],
      temperature: 0.3,
      response_format: { type: 'json_object' },
    });

    const raw = response.choices[0]?.message?.content;
    if (!raw) {
      throw new Error('No response from LLM');
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error('LLM returned invalid JSON');
    }

    // Extract questions array from response
    const questionsRaw =
      typeof parsed === 'object' &&
      parsed !== null &&
      'questions' in parsed
        ? (parsed as Record<string, unknown>).questions
        : parsed;

    // Validate LLM-generated questions
    const llmResult = onboardingQuestionsArraySchema.safeParse(questionsRaw);
    if (!llmResult.success) {
      console.error('LLM questions validation error:', llmResult.error.flatten());
      throw new Error('LLM returned invalid question format');
    }

    // Append the 3 fixed guidance questions
    const allQuestions: OnboardingQuestion[] = [
      ...llmResult.data,
      ...FIXED_GUIDANCE_QUESTIONS,
    ];

    // Insert question set
    const { data: questionSet, error: insertError } = await supabase
      .from('onboarding_question_sets')
      .insert({
        user_id: user.id,
        questions_json: allQuestions,
        status: 'PENDING',
      })
      .select('id')
      .single();

    if (insertError) {
      console.error('Question set insert error:', insertError);
      return NextResponse.json(
        { error: 'Failed to save onboarding questions' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      questionSetId: questionSet.id,
      questions: allQuestions,
    });
  } catch (error) {
    console.error('Onboarding generate error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}
