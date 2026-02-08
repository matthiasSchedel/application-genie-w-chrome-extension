'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface OnboardingStatus {
  completenessScore: number;
  nextBestAction: {
    id: string;
    title: string;
    description: string;
    deepLink: string;
    estimatedTimeSec: number;
  };
}

interface ContextWarningBannerProps {
  /** When provided, the "Answer now" button calls this instead of navigating */
  onOpenQuestions?: () => void;
}

const DISMISS_KEY = 'context-warning-dismissed';

/**
 * A non-blocking, dismissible warning banner that appears when
 * the user's context completeness score is below 70.
 * Fetches /api/onboarding/status on mount.
 */
export default function ContextWarningBanner({
  onOpenQuestions,
}: ContextWarningBannerProps = {}) {
  const [status, setStatus] = useState<OnboardingStatus | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Check sessionStorage for previous dismissal
    if (sessionStorage.getItem(DISMISS_KEY) === '1') {
      setDismissed(true);
      return;
    }

    fetch('/api/onboarding/status')
      .then((res) => {
        if (!res.ok) return null;
        return res.json();
      })
      .then((data) => {
        if (data) setStatus(data);
      })
      .catch(() => {
        // Silently fail — this is a non-blocking nudge
      });
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    sessionStorage.setItem(DISMISS_KEY, '1');
  };

  // Don't render if dismissed, loading, or score is already good
  if (dismissed || !status || status.completenessScore >= 70) {
    return null;
  }

  return (
    <div className="rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4 mb-6">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5">
          <svg
            className="h-5 w-5 text-amber-500"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 6a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 6zm0 9a1 1 0 100-2 1 1 0 000 2z"
              clipRule="evenodd"
            />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
            Your context is {status.completenessScore}/100. Answer 3 quick
            questions to improve your next CV.
          </p>
        </div>
        <div className="flex-shrink-0 flex items-center gap-2">
          {onOpenQuestions ? (
            <button
              onClick={onOpenQuestions}
              className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md bg-amber-600 text-white hover:bg-amber-700 transition-colors"
            >
              Answer now
            </button>
          ) : (
            <Link
              href="/app/onboarding"
              className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md bg-amber-600 text-white hover:bg-amber-700 transition-colors"
            >
              Answer now
            </Link>
          )}
          <button
            onClick={handleDismiss}
            className="text-xs text-amber-600 dark:text-amber-400 hover:underline"
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
