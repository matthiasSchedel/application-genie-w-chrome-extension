import { createClient } from '@/lib/supabase/server';
import { computeOnboardingStatus } from '@/lib/onboarding-status';
import { redirect } from 'next/navigation';
import Link from 'next/link';

export default async function WelcomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const status = await computeOnboardingStatus(supabase, user.id);

  // If user has reference text AND at least one generation, skip welcome
  if (status.hasReferenceText && status.hasAnyGeneration) {
    redirect('/app');
  }

  const { completenessScore, nextBestAction } = status;

  // Score ring color based on value
  const scoreColor =
    completenessScore >= 70
      ? 'text-green-500'
      : completenessScore >= 40
        ? 'text-amber-500'
        : 'text-red-500';

  const scoreTrackColor =
    completenessScore >= 70
      ? 'stroke-green-100 dark:stroke-green-900/30'
      : completenessScore >= 40
        ? 'stroke-amber-100 dark:stroke-amber-900/30'
        : 'stroke-red-100 dark:stroke-red-900/30';

  const scoreStrokeColor =
    completenessScore >= 70
      ? 'stroke-green-500'
      : completenessScore >= 40
        ? 'stroke-amber-500'
        : 'stroke-red-500';

  // SVG circle progress calculation
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (completenessScore / 100) * circumference;

  return (
    <div className="px-4 py-12 sm:px-0">
      <div className="max-w-lg mx-auto text-center space-y-8">
        {/* Hero */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">
            Let&apos;s get you started
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-lg">
            Just a few steps to generate your first tailored CV.
          </p>
        </div>

        {/* Score Ring */}
        <div className="flex justify-center">
          <div className="relative w-36 h-36">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                strokeWidth="8"
                className={scoreTrackColor}
              />
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                className={scoreStrokeColor}
                style={{ transition: 'stroke-dashoffset 0.6s ease' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-3xl font-bold ${scoreColor}`}>
                {completenessScore}
              </span>
              <span className="text-xs text-gray-400 dark:text-gray-500">
                / 100
              </span>
            </div>
          </div>
        </div>

        <p className="text-sm text-gray-500 dark:text-gray-400">
          Context completeness — the higher, the better your tailored CVs.
        </p>

        {/* Next Best Action - Primary CTA */}
        <div className="bg-white dark:bg-gray-800 shadow-lg rounded-xl p-6 text-left">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-2">
            Recommended next step
          </p>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-1">
            {nextBestAction.title}
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            {nextBestAction.description}
          </p>
          <div className="flex items-center gap-3">
            <Link
              href={nextBestAction.deepLink}
              className="inline-flex items-center px-5 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors shadow-sm"
            >
              {nextBestAction.title}
            </Link>
            {nextBestAction.estimatedTimeSec > 0 && (
              <span className="text-xs text-gray-400 dark:text-gray-500">
                ~{Math.ceil(nextBestAction.estimatedTimeSec / 60)} min
              </span>
            )}
          </div>
        </div>

        {/* Secondary Actions */}
        <div className="flex items-center justify-center gap-6 text-sm">
          <Link
            href="/app/new"
            className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
          >
            Generate anyway
          </Link>
          <span className="text-gray-300 dark:text-gray-600">|</span>
          <Link
            href="/app"
            className="text-gray-500 dark:text-gray-400 hover:underline"
          >
            Skip for now
          </Link>
        </div>
      </div>
    </div>
  );
}
