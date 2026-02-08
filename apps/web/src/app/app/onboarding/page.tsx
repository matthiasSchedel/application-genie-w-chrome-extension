import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import OnboardingForm from './onboarding-form';
import type { OnboardingQuestion } from '@application-genie/shared';
import Link from 'next/link';

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Check for PENDING onboarding question set
  const { data: questionSet } = await supabase
    .from('onboarding_question_sets')
    .select('id, questions_json')
    .eq('user_id', user.id)
    .eq('status', 'PENDING')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (!questionSet) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          Onboarding Complete
        </h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          You have no pending onboarding questions. Your knowledge profile is up
          to date.
        </p>
        <div className="flex gap-4">
          <Link
            href="/app"
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg text-sm transition-colors"
          >
            Go to Dashboard
          </Link>
          <Link
            href="/app/settings"
            className="px-6 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 font-medium rounded-lg text-sm transition-colors"
          >
            Open Settings
          </Link>
        </div>
      </div>
    );
  }

  const questions = questionSet.questions_json as OnboardingQuestion[];

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
        Tell Us About Yourself
      </h2>
      <p className="text-gray-600 dark:text-gray-400 mb-8">
        These questions are based on your reference CV. Your answers help us
        generate better tailored CVs for every job you apply to. You can skip
        questions you prefer not to answer.
      </p>

      <OnboardingForm
        questionSetId={questionSet.id}
        questions={questions}
      />
    </div>
  );
}
