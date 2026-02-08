import { SupabaseClient } from '@supabase/supabase-js';
import { DIMENSION_MARKERS } from '@application-genie/shared';

/**
 * Shape returned by computeOnboardingStatus().
 * Matches the /api/onboarding/status response contract.
 */
export interface NextBestAction {
  id: string;
  title: string;
  description: string;
  deepLink: string;
  estimatedTimeSec: number;
}

export interface DimensionScore {
  score: number;
  max: number;
}

export interface CompletenessBreakdown {
  reference: DimensionScore;
  profileBasics: DimensionScore;
  links: DimensionScore;
  knowledge: DimensionScore;
  userContext: DimensionScore;
  preferenceContext: DimensionScore;
}

export interface OnboardingStatus {
  hasReferenceText: boolean;
  hasLinkedInConnected: boolean;
  hasAnyGeneration: boolean;
  hasOptimizationPrefs: boolean;
  completenessScore: number;
  completenessBreakdown: CompletenessBreakdown;
  nextBestAction: NextBestAction;
}

/**
 * Compute the onboarding status for a user.
 *
 * Score formula (deterministic, 0-100):
 *   - Has reference CV with extracted_text: 40 pts
 *   - Has profile basics (name + phone + location): 15 pts
 *   - Has at least one profile link: 5 pts
 *   - Has onboarding knowledge answers (4 pts per answer, max 20 pts)
 *   - Has user_context text in profile: 10 pts
 *   - Has optimization_prefs with primaryGoal set: 10 pts
 *
 * nextBestAction priority chain:
 *   1. No reference text -> Upload reference CV
 *   2. Has reference text but score < 70 -> Answer quick questions
 *   3. No optimization prefs -> Set preferences (30 seconds)
 *   4. No generation exists -> Generate first CV
 *   5. Else -> Improve results
 */
export async function computeOnboardingStatus(
  supabase: SupabaseClient,
  userId: string
): Promise<OnboardingStatus> {
  // Run all queries in parallel
  const [cvResult, profileResult, knowledgeResult, generationResult] =
    await Promise.all([
      supabase
        .from('cvs')
        .select('extracted_text')
        .eq('user_id', userId)
        .limit(1)
        .maybeSingle(),
      supabase
        .from('user_profiles')
        .select('full_name, phone, location, links, user_context, optimization_prefs')
        .eq('user_id', userId)
        .maybeSingle(),
      supabase
        .from('user_knowledge')
        .select('id')
        .eq('user_id', userId),
      supabase
        .from('generated_cvs')
        .select('id')
        .eq('user_id', userId)
        .limit(1),
    ]);

  // --- Flags ---
  const hasReferenceText = !!(cvResult.data?.extracted_text);
  const hasLinkedInConnected = false; // Not yet implemented
  const hasAnyGeneration =
    !!(generationResult.data && generationResult.data.length > 0);

  // --- Per-dimension scores ---
  const profile = profileResult.data;
  const userContextText = ((profile?.user_context as string) || '').trim();
  const optimizationPrefs = profile?.optimization_prefs as Record<string, unknown> | null;
  const hasOptimizationPrefs = !!(optimizationPrefs && optimizationPrefs.primaryGoal);

  // Reference CV: 40 pts
  const refScore = hasReferenceText ? 40 : 0;

  // Profile basics (name + phone + location): 15 pts
  const basicsScore =
    profile?.full_name && profile?.phone && profile?.location ? 15 : 0;

  // At least one profile link: 5 pts
  const links = (profile?.links as { label: string; url: string }[]) || [];
  const linksScore = links.length > 0 ? 5 : 0;

  // Onboarding knowledge answers: 4 pts per answer, max 20 pts
  const answerCount = knowledgeResult.data?.length ?? 0;
  const knowledgeScore = Math.min(answerCount * 4, 20);

  // user_context text: 10 pts
  // Award 2 pts per micro-question dimension marker found (max 10 pts),
  // or full 10 pts if user_context has >= 50 chars (legacy free-text).
  let contextScore = 0;
  if (userContextText.length > 0) {
    const markerValues = Object.values(DIMENSION_MARKERS);
    const foundMarkers = markerValues.filter((m) =>
      userContextText.includes(m)
    ).length;
    if (foundMarkers > 0) {
      contextScore = Math.min(foundMarkers * 2, 10);
    } else if (userContextText.length >= 50) {
      contextScore = 10;
    } else {
      // Short free-text, give partial credit
      contextScore = 5;
    }
  }

  // Optimization preferences: 10 pts
  const prefScore = hasOptimizationPrefs ? 10 : 0;

  const score = refScore + basicsScore + linksScore + knowledgeScore + contextScore + prefScore;

  const completenessBreakdown: CompletenessBreakdown = {
    reference: { score: refScore, max: 40 },
    profileBasics: { score: basicsScore, max: 15 },
    links: { score: linksScore, max: 5 },
    knowledge: { score: knowledgeScore, max: 20 },
    userContext: { score: contextScore, max: 10 },
    preferenceContext: { score: prefScore, max: 10 },
  };

  // --- Next Best Action (deterministic priority chain) ---
  let nextBestAction: NextBestAction;

  if (!hasReferenceText) {
    nextBestAction = {
      id: 'upload-cv',
      title: 'Upload your reference CV',
      description:
        'Upload a PDF of your existing CV so the AI can tailor it to each job.',
      deepLink: '/app/upload-cv',
      estimatedTimeSec: 30,
    };
  } else if (score < 70 && answerCount < 3) {
    nextBestAction = {
      id: 'answer-questions',
      title: 'Answer quick questions',
      description:
        'Answer a few questions about your experience to improve every future CV.',
      deepLink: '/app/onboarding',
      estimatedTimeSec: 120,
    };
  } else if (!hasOptimizationPrefs) {
    nextBestAction = {
      id: 'set-preferences',
      title: 'Set preferences (30 seconds)',
      description:
        'Tell us what you\'re optimizing for — cash, growth, learning, or more — to get better tailored CVs.',
      deepLink: '/app/preferences',
      estimatedTimeSec: 30,
    };
  } else if (!hasAnyGeneration) {
    nextBestAction = {
      id: 'generate-first-cv',
      title: 'Generate your first CV',
      description:
        'Paste a job posting and get a tailored CV in under 30 seconds.',
      deepLink: '/app/new',
      estimatedTimeSec: 30,
    };
  } else {
    nextBestAction = {
      id: 'improve-results',
      title: 'Improve your results',
      description:
        'Add more context to your profile to get even better tailored CVs.',
      deepLink: '/app/onboarding',
      estimatedTimeSec: 120,
    };
  }

  return {
    hasReferenceText,
    hasLinkedInConnected,
    hasAnyGeneration,
    hasOptimizationPrefs,
    completenessScore: score,
    completenessBreakdown,
    nextBestAction,
  };
}
