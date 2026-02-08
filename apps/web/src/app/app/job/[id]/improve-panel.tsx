'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import MicroQuestionsModal from '../../components/micro-questions-modal';

interface ImprovePanelProps {
  jobRecordId: string;
  url: string;
  pageTitle: string | null;
  jobText: string | null;
}

export default function ImprovePanel({
  jobRecordId,
  url,
  pageTitle,
  jobText,
}: ImprovePanelProps) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [error, setError] = useState('');

  const handleRegenerate = useCallback(async () => {
    if (!jobText) {
      setError('No job text available to regenerate.');
      return;
    }

    setRegenerating(true);
    setError('');

    try {
      const res = await fetch('/api/cv/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url,
          pageTitle: pageTitle || undefined,
          jobText,
          jobRecordId,
          force: true,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Regeneration failed');
      }

      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Regeneration failed');
    } finally {
      setRegenerating(false);
    }
  }, [jobText, url, pageTitle, jobRecordId, router]);

  const handleQuestionsComplete = useCallback(
    async (_newScore: number) => {
      setModalOpen(false);
      // Auto-trigger regeneration after answering questions
      await handleRegenerate();
    },
    [handleRegenerate]
  );

  return (
    <>
      <div className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 border border-indigo-200 dark:border-indigo-800 shadow rounded-lg p-5 mb-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
              Improve this CV in 60 seconds
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Answer 2 quick questions tailored to this job, then regenerate for a better match.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            onClick={() => setModalOpen(true)}
            disabled={regenerating}
            className="inline-flex items-center px-4 py-2 rounded-lg shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Answer 2 questions
          </button>
          <button
            onClick={handleRegenerate}
            disabled={regenerating || !jobText}
            className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {regenerating ? (
              <span className="flex items-center gap-2">
                <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 dark:border-gray-300" />
                Regenerating...
              </span>
            ) : (
              'Regenerate now'
            )}
          </button>
        </div>

        {error && (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>
        )}
      </div>

      <MicroQuestionsModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onComplete={handleQuestionsComplete}
        limit={2}
        jobRecordId={jobRecordId}
      />
    </>
  );
}
