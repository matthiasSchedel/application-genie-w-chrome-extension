'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const TEMPLATES = [
  { id: 'DEFAULT_MODERN', label: 'Default Modern' },
  { id: 'COMPACT_PRO', label: 'Compact Pro' },
];

interface TemplateSwitcherProps {
  generatedCvId: string;
  currentTemplate?: string;
}

export default function TemplateSwitcher({
  generatedCvId,
  currentTemplate,
}: TemplateSwitcherProps) {
  const router = useRouter();
  const [selected, setSelected] = useState(
    currentTemplate || 'DEFAULT_MODERN'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleApply = async () => {
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/cv/rerender', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          generatedCvId,
          template: selected,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Re-render failed');
      }

      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Re-render failed');
    } finally {
      setLoading(false);
    }
  };

  const isChanged = selected !== (currentTemplate || 'DEFAULT_MODERN');

  return (
    <div className="flex items-center gap-3">
      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
        Template:
      </label>
      <select
        value={selected}
        onChange={(e) => setSelected(e.target.value)}
        disabled={loading}
        aria-label="CV template"
        title="Select CV template"
        className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
      >
        {TEMPLATES.map((t) => (
          <option key={t.id} value={t.id}>
            {t.label}
          </option>
        ))}
      </select>
      {isChanged && (
        <button
          onClick={handleApply}
          disabled={loading}
          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
        >
          {loading ? 'Applying...' : 'Apply'}
        </button>
      )}
      {error && (
        <span className="text-xs text-red-600 dark:text-red-400">{error}</span>
      )}
    </div>
  );
}
