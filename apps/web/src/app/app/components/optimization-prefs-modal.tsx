'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  OPTIMIZATION_QUESTIONS,
  TOTAL_OPTIMIZATION_STEPS,
  isCompoundQuestion,
  type OptQuestionItem,
  type OptimizationPrefs,
} from '@application-genie/shared';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface OptimizationPrefsModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called after prefs are saved; receives the new completeness score delta */
  onComplete?: (scoreDelta: number) => void;
}

type ModalPhase = 'loading' | 'questions' | 'submitting' | 'success' | 'error';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Build default answers from the question catalog */
function buildDefaults(): Record<string, string | string[]> {
  const defaults: Record<string, string | string[]> = {};
  for (const q of OPTIMIZATION_QUESTIONS) {
    if (isCompoundQuestion(q)) {
      for (const part of q.parts) {
        defaults[part.id] = part.defaultValue;
      }
    } else {
      defaults[q.id] = q.defaultValue;
    }
  }
  return defaults;
}

/** Convert answers map into an OptimizationPrefs-shaped partial object */
function answersToPrefs(
  answers: Record<string, string | string[]>
): Partial<OptimizationPrefs> {
  const prefs: Record<string, unknown> = {};

  // Simple fields
  if (answers.primaryGoal) prefs.primaryGoal = answers.primaryGoal;
  if (answers.secondaryGoals)
    prefs.secondaryGoals = Array.isArray(answers.secondaryGoals)
      ? answers.secondaryGoals
      : [answers.secondaryGoals];
  if (answers.roleOrientation) prefs.roleOrientation = answers.roleOrientation;
  if (answers.riskTolerance) prefs.riskTolerance = answers.riskTolerance;
  if (answers.timeHorizon) prefs.timeHorizon = answers.timeHorizon;

  // Compound: work style
  if (answers.workStyle) {
    const ws = Array.isArray(answers.workStyle)
      ? answers.workStyle
      : [answers.workStyle];
    prefs.workStyle = {
      remote: ws.includes('remote'),
      hybrid: ws.includes('hybrid'),
      onsite: ws.includes('onsite'),
      travel: 'none',
    };
  }

  // Compound: compensation
  if (answers.compensationPreference) {
    const cp = Array.isArray(answers.compensationPreference)
      ? answers.compensationPreference
      : [answers.compensationPreference];
    prefs.compensationPreference = {
      cash: cp.includes('cash'),
      equity: cp.includes('equity'),
      bonus: cp.includes('bonus'),
    };
  }

  return prefs as Partial<OptimizationPrefs>;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function OptimizationPrefsModal({
  isOpen,
  onClose,
  onComplete,
}: OptimizationPrefsModalProps) {
  const [phase, setPhase] = useState<ModalPhase>('loading');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>(
    buildDefaults
  );
  const [scoreDelta, setScoreDelta] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  // Load existing prefs when modal opens
  useEffect(() => {
    if (!isOpen) return;

    setPhase('loading');
    setCurrentIdx(0);
    setScoreDelta(0);
    setErrorMsg('');

    fetch('/api/preferences/optimization')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load preferences');
        return res.json();
      })
      .then((data) => {
        if (data.isSet && data.prefs) {
          // Pre-fill answers from stored prefs
          const stored = data.prefs as OptimizationPrefs;
          const filled: Record<string, string | string[]> = {
            ...buildDefaults(),
          };
          if (stored.primaryGoal) filled.primaryGoal = stored.primaryGoal;
          if (stored.secondaryGoals) filled.secondaryGoals = stored.secondaryGoals;
          if (stored.roleOrientation) filled.roleOrientation = stored.roleOrientation;
          if (stored.riskTolerance) filled.riskTolerance = stored.riskTolerance;
          if (stored.timeHorizon) filled.timeHorizon = stored.timeHorizon;
          if (stored.workStyle) {
            const ws = stored.workStyle;
            filled.workStyle = [
              ws.remote && 'remote',
              ws.hybrid && 'hybrid',
              ws.onsite && 'onsite',
            ].filter(Boolean) as string[];
          }
          if (stored.compensationPreference) {
            const cp = stored.compensationPreference;
            filled.compensationPreference = [
              cp.cash && 'cash',
              cp.equity && 'equity',
              cp.bonus && 'bonus',
            ].filter(Boolean) as string[];
          }
          setAnswers(filled);
        } else {
          setAnswers(buildDefaults());
        }
        setPhase('questions');
      })
      .catch((err) => {
        // Even on fetch error, let the user proceed with defaults
        setAnswers(buildDefaults());
        setPhase('questions');
        console.error('Failed to load existing prefs:', err);
      });
  }, [isOpen]);

  // -------------------------------------------------------------------------
  // Current question
  // -------------------------------------------------------------------------

  const currentQuestion = OPTIMIZATION_QUESTIONS[currentIdx] as
    | OptQuestionItem
    | undefined;

  // -------------------------------------------------------------------------
  // Selection handlers
  // -------------------------------------------------------------------------

  const handleSelectChip = useCallback(
    (fieldId: string, value: string, type: 'single_select' | 'multi_select', maxSelections?: number) => {
      if (type === 'single_select') {
        setAnswers((prev) => ({ ...prev, [fieldId]: value }));
      } else {
        // multi_select — toggle
        setAnswers((prev) => {
          const existing = (prev[fieldId] as string[]) || [];
          let next: string[];
          if (existing.includes(value)) {
            next = existing.filter((v) => v !== value);
          } else {
            // Enforce max selections
            if (maxSelections && existing.length >= maxSelections) {
              // Replace the oldest selection
              next = [...existing.slice(1), value];
            } else {
              next = [...existing, value];
            }
          }
          return { ...prev, [fieldId]: next };
        });
      }
    },
    []
  );

  // -------------------------------------------------------------------------
  // Navigation
  // -------------------------------------------------------------------------

  const handleNext = useCallback(() => {
    if (currentIdx < OPTIMIZATION_QUESTIONS.length - 1) {
      setCurrentIdx((i) => i + 1);
    } else {
      submitPrefs();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIdx]);

  const handleSkip = useCallback(() => {
    if (currentIdx < OPTIMIZATION_QUESTIONS.length - 1) {
      setCurrentIdx((i) => i + 1);
    } else {
      submitPrefs();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIdx]);

  // -------------------------------------------------------------------------
  // Submit
  // -------------------------------------------------------------------------

  const submitPrefs = useCallback(async () => {
    setPhase('submitting');

    const prefs = answersToPrefs(answers);

    try {
      const res = await fetch('/api/preferences/optimization', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(prefs),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to save');
      }

      // Compute approximate score delta (optimization prefs = +10 if new)
      setScoreDelta(10);
      setPhase('success');
      onComplete?.(10);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save');
      setPhase('error');
    }
  }, [answers, onComplete]);

  // -------------------------------------------------------------------------
  // Render gate
  // -------------------------------------------------------------------------

  if (!isOpen) return null;

  // -------------------------------------------------------------------------
  // Chip selected helper
  // -------------------------------------------------------------------------

  const isChipSelected = (fieldId: string, value: string): boolean => {
    const answer = answers[fieldId];
    if (!answer) return false;
    if (Array.isArray(answer)) return answer.includes(value);
    return answer === value;
  };

  // -------------------------------------------------------------------------
  // UI
  // -------------------------------------------------------------------------

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 transition-opacity"
        onClick={onClose}
      />

      {/* Card */}
      <div className="relative w-full max-w-lg mx-4 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* ─── Loading ─── */}
        {phase === 'loading' && (
          <div className="p-10 text-center">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
            <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
              Loading preferences...
            </p>
          </div>
        )}

        {/* ─── Questions ─── */}
        {phase === 'questions' && currentQuestion && (
          <div className="p-6">
            {/* Progress bar */}
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {currentQuestion.step} of {TOTAL_OPTIMIZATION_STEPS}
              </span>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                aria-label="Close"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 mb-6">
              <div
                className="bg-indigo-500 h-1.5 rounded-full transition-all duration-300"
                style={{
                  width: `${(currentQuestion.step / TOTAL_OPTIMIZATION_STEPS) * 100}%`,
                }}
              />
            </div>

            {/* Title */}
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
              {currentQuestion.title}
            </h3>

            {/* ─── Simple question ─── */}
            {!isCompoundQuestion(currentQuestion) && (
              <>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
                  {currentQuestion.prompt}
                </p>

                <div className="flex flex-wrap gap-2 mb-6">
                  {currentQuestion.options.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        handleSelectChip(
                          currentQuestion.id,
                          opt.value,
                          currentQuestion.type,
                          currentQuestion.maxSelections
                        )
                      }
                      className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                        isChipSelected(currentQuestion.id, opt.value)
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:border-indigo-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {currentQuestion.type === 'multi_select' &&
                  currentQuestion.maxSelections && (
                    <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">
                      Select up to {currentQuestion.maxSelections}
                    </p>
                  )}
              </>
            )}

            {/* ─── Compound question ─── */}
            {isCompoundQuestion(currentQuestion) && (
              <div className="space-y-5">
                {currentQuestion.parts.map((part) => (
                  <div key={part.id}>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
                      {part.prompt}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {part.options.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            handleSelectChip(
                              part.id,
                              opt.value,
                              part.type,
                              part.maxSelections
                            )
                          }
                          className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                            isChipSelected(part.id, opt.value)
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:border-indigo-400'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between mt-6">
              {currentQuestion.skippable ? (
                <button
                  onClick={handleSkip}
                  className="text-sm text-gray-500 dark:text-gray-400 hover:underline"
                >
                  Skip
                </button>
              ) : (
                <div />
              )}
              <button
                onClick={handleNext}
                className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
              >
                {currentIdx < OPTIMIZATION_QUESTIONS.length - 1
                  ? 'Next'
                  : 'Finish'}
              </button>
            </div>
          </div>
        )}

        {/* ─── Submitting ─── */}
        {phase === 'submitting' && (
          <div className="p-10 text-center">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
            <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
              Saving your preferences...
            </p>
          </div>
        )}

        {/* ─── Success ─── */}
        {phase === 'success' && (
          <div className="p-8 text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-green-100 dark:bg-green-900/30 mb-4">
              <svg
                className="w-7 h-7 text-green-600 dark:text-green-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
              Saved!
            </h3>
            {scoreDelta > 0 && (
              <p className="text-sm text-green-600 dark:text-green-400 font-medium mb-1">
                +{scoreDelta} context score
              </p>
            )}
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
              Your preferences will improve every CV you generate.
            </p>
            <div className="flex flex-col items-center gap-3">
              <Link
                href="/app/new"
                onClick={onClose}
                className="inline-flex items-center px-5 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
              >
                Regenerate next CV
              </Link>
              <button
                onClick={onClose}
                className="text-sm text-gray-500 dark:text-gray-400 hover:underline"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* ─── Error ─── */}
        {phase === 'error' && (
          <div className="p-8 text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-red-100 dark:bg-red-900/30 mb-4">
              <svg
                className="w-7 h-7 text-red-600 dark:text-red-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Something went wrong
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              {errorMsg}
            </p>
            <button
              onClick={onClose}
              className="px-5 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
