'use client';

import { useEffect, useState } from 'react';

interface ChangesPanelProps {
  /** ID of the currently viewed generated CV */
  cvId: string;
  /** ID of the previous version's generated CV */
  prevCvId: string;
}

export default function ChangesPanel({ cvId, prevCvId }: ChangesPanelProps) {
  const [changes, setChanges] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');

    fetch(`/api/cv/changes?cvId=${cvId}&prevCvId=${prevCvId}`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load changes');
        return res.json();
      })
      .then((data) => {
        setChanges(data.changes || []);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load');
      })
      .finally(() => setLoading(false));
  }, [cvId, prevCvId]);

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 mb-6 animate-pulse">
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-3" />
        <div className="space-y-2">
          <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
          <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
        </div>
      </div>
    );
  }

  if (error) {
    return null; // Silent fail — not critical
  }

  if (changes.length === 0) {
    return null;
  }

  return (
    <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 shadow rounded-lg p-5 mb-6">
      <h3 className="text-sm font-semibold text-emerald-800 dark:text-emerald-300 mb-3">
        What changed in this version
      </h3>
      <ul className="space-y-1.5">
        {changes.map((change, i) => (
          <li
            key={i}
            className="flex items-start gap-2 text-sm text-emerald-700 dark:text-emerald-400"
          >
            <span className="mt-0.5 flex-shrink-0">+</span>
            <span>{change}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
