'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface RegenerateButtonProps {
  url: string;
  pageTitle: string | null;
  jobText: string | null;
  jobRecordId: string;
}

export default function RegenerateButton({
  url,
  pageTitle,
  jobText,
  jobRecordId,
}: RegenerateButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegenerate = async () => {
    if (!jobText) {
      setError('No job text available to regenerate.');
      return;
    }

    setLoading(true);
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

      // Refresh the page to show updated data
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Regeneration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={handleRegenerate}
        disabled={loading}
        className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? (
          <span className="flex items-center gap-2">
            <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 dark:border-gray-300" />
            Regenerating...
          </span>
        ) : (
          'Generate Again'
        )}
      </button>
      {error && (
        <p className="w-full text-sm text-red-600 dark:text-red-400 mt-1">
          {error}
        </p>
      )}
    </>
  );
}
