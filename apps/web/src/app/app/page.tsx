import { createClient } from '@/lib/supabase/server';
import { computeOnboardingStatus } from '@/lib/onboarding-status';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import DashboardHero from './components/dashboard-hero';

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const status = await computeOnboardingStatus(supabase, user.id);

  // First-run routing: redirect to welcome if missing CV or no generation yet
  if (!status.hasReferenceText || !status.hasAnyGeneration) {
    redirect('/app/welcome');
  }

  const { completenessScore, nextBestAction, hasOptimizationPrefs } = status;

  // Fetch optimization prefs primary goal for display
  const { data: profileForPrefs } = await supabase
    .from('user_profiles')
    .select('optimization_prefs')
    .eq('user_id', user.id)
    .single();

  const optimizationPrefs = profileForPrefs?.optimization_prefs as Record<string, unknown> | null;
  const primaryGoal = (optimizationPrefs?.primaryGoal as string) || null;

  // Fetch user's CV status (for quick actions below)
  const { data: cvs } = await supabase
    .from('cvs')
    .select('id, created_at')
    .eq('user_id', user.id)
    .limit(1);

  const hasCv = cvs && cvs.length > 0;

  // Fetch recent job records count
  const { count: jobCount } = await supabase
    .from('job_records')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id);

  return (
    <div className="px-4 py-6 sm:px-0">
      <div className="space-y-8">
        {/* Top Section: Context Score + Next Best Action (client component for modal) */}
        <DashboardHero
          initialScore={completenessScore}
          initialNextBestAction={nextBestAction}
          hasOptimizationPrefs={hasOptimizationPrefs}
          primaryGoal={primaryGoal}
        />

        {/* Welcome */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Welcome back!
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Your AI-powered job application assistant. Generate tailored CVs for
            each job posting.
          </p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Step 1: Upload CV */}
          <div
            className={`bg-white dark:bg-gray-800 shadow rounded-lg p-6 ${!hasCv ? 'ring-2 ring-indigo-500' : ''}`}
          >
            <div className="flex items-center gap-3 mb-3">
              <span
                className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${hasCv ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400'}`}
              >
                {hasCv ? '\u2713' : '1'}
              </span>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Upload CV
              </h3>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              {hasCv
                ? `Reference CV uploaded on ${new Date(cvs[0].created_at).toLocaleDateString()}`
                : 'Upload your reference CV to get started'}
            </p>
            <Link
              href="/app/upload-cv"
              className={`inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                hasCv
                  ? 'border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
            >
              {hasCv ? 'Replace CV' : 'Upload CV'}
            </Link>
          </div>

          {/* Step 2: Generate */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
            <div className="flex items-center gap-3 mb-3">
              <span className="flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400">
                2
              </span>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                New Job
              </h3>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              Paste a job posting and generate a tailored CV PDF
            </p>
            <Link
              href="/app/new"
              className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
            >
              Generate Tailored CV
            </Link>
          </div>

          {/* Step 3: History */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
            <div className="flex items-center gap-3 mb-3">
              <span className="flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                3
              </span>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                History
              </h3>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              {jobCount
                ? `${jobCount} job application${jobCount === 1 ? '' : 's'} tracked`
                : 'No job applications yet'}
            </p>
            <Link
              href="/app/history"
              className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              View History
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
