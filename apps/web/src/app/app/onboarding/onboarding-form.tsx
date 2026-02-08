'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { OnboardingQuestion } from '@application-genie/shared';

interface OnboardingFormProps {
  questionSetId: string;
  questions: OnboardingQuestion[];
}

const CATEGORY_LABELS: Record<string, string> = {
  skills: 'Skills & Technical Strengths',
  achievements: 'Achievements & Impact',
  role_preferences: 'Role Preferences',
  domains: 'Domains & Industries',
  constraints: 'Constraints & Preferences',
  guidance: 'Guidance for CV Generation',
};

const CATEGORY_ORDER = [
  'skills',
  'achievements',
  'role_preferences',
  'domains',
  'constraints',
  'guidance',
];

export default function OnboardingForm({
  questionSetId,
  questions,
}: OnboardingFormProps) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<number, string>>(
    () => Object.fromEntries(questions.map((_, i) => [i, '']))
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (index: number, value: string) => {
    setAnswers((prev) => ({ ...prev, [index]: value }));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');

    try {
      const answersPayload = questions.map((q, i) => ({
        question: q.question,
        answer: answers[i] || '',
        category: q.category,
      }));

      const res = await fetch('/api/onboarding/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionSetId,
          answers: answersPayload,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Submission failed');
      }

      router.push('/app');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  // Group questions by category in display order
  const grouped = CATEGORY_ORDER.map((cat) => ({
    category: cat,
    label: CATEGORY_LABELS[cat] || cat,
    items: questions
      .map((q, i) => ({ ...q, index: i }))
      .filter((q) => q.category === cat),
  })).filter((g) => g.items.length > 0);

  const answeredCount = Object.values(answers).filter(
    (a) => a.trim().length > 0
  ).length;

  return (
    <div className="space-y-8">
      {grouped.map((group) => (
        <section
          key={group.category}
          className="bg-white dark:bg-gray-800 shadow rounded-lg p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            {group.category === 'guidance' && (
              <span className="inline-block w-2 h-2 rounded-full bg-amber-500" />
            )}
            {group.label}
          </h3>
          {group.category === 'guidance' && (
            <p className="text-xs text-amber-600 dark:text-amber-400 mb-4">
              These answers guide how your CV is tailored for every application.
              Paid plans use these for enhanced generation.
            </p>
          )}

          <div className="space-y-5">
            {group.items.map((q) => (
              <div key={q.index}>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {q.question}
                </label>
                <textarea
                  value={answers[q.index] || ''}
                  onChange={(e) => handleChange(q.index, e.target.value)}
                  placeholder={q.placeholder || ''}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-y"
                />
              </div>
            ))}
          </div>
        </section>
      ))}

      {/* Submit */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {answeredCount} of {questions.length} answered
        </p>
        <div className="flex items-center gap-4">
          {error && (
            <span className="text-sm text-red-600 dark:text-red-400">
              {error}
            </span>
          )}
          <button
            onClick={() => router.push('/app')}
            className="px-5 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 font-medium rounded-lg text-sm transition-colors"
          >
            Skip for Now
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? 'Saving...' : 'Save & Continue'}
          </button>
        </div>
      </div>
    </div>
  );
}
