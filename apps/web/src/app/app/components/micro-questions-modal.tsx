'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { MicroQuestionDTO } from '@application-genie/shared';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface MicroQuestionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called after all answers are saved with the new completeness score */
  onComplete?: (newScore: number) => void;
  /** Number of questions to fetch (default 3) */
  limit?: number;
  /** When set, questions are prioritised by job-text keywords */
  jobRecordId?: string;
}

type AnswerMap = Record<string, string | string[]>;

type ModalPhase = 'loading' | 'questions' | 'submitting' | 'success' | 'error';

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function MicroQuestionsModal({
  isOpen,
  onClose,
  onComplete,
  limit = 3,
  jobRecordId,
}: MicroQuestionsModalProps) {
  const pathname = usePathname();

  const [phase, setPhase] = useState<ModalPhase>('loading');
  const [questions, setQuestions] = useState<MicroQuestionDTO[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [newScore, setNewScore] = useState(0);
  const [scoreDelta, setScoreDelta] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch questions when modal opens
  useEffect(() => {
    if (!isOpen) return;

    setPhase('loading');
    setCurrentIdx(0);
    setAnswers({});
    setNewScore(0);
    setScoreDelta(0);
    setErrorMsg('');

    const params = new URLSearchParams({ limit: String(limit) });
    if (jobRecordId) params.set('jobRecordId', jobRecordId);

    fetch(`/api/onboarding/questions?${params.toString()}`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load questions');
        return res.json();
      })
      .then((data) => {
        if (!data.questions || data.questions.length === 0) {
          setPhase('success');
          setNewScore(100);
          setScoreDelta(0);
          return;
        }
        setQuestions(data.questions);
        setPhase('questions');
      })
      .catch((err) => {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load');
        setPhase('error');
      });
  }, [isOpen, limit, jobRecordId]);

  // -------------------------------------------------------------------------
  // Answer handlers
  // -------------------------------------------------------------------------

  const currentQuestion = questions[currentIdx] as MicroQuestionDTO | undefined;

  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;

  const handleSelectChip = useCallback(
    (value: string) => {
      if (!currentQuestion) return;

      if (currentQuestion.type === 'single_select') {
        setAnswers((prev) => ({ ...prev, [currentQuestion.id]: value }));
      } else {
        // multi_select — toggle
        setAnswers((prev) => {
          const existing = (prev[currentQuestion.id] as string[]) || [];
          const next = existing.includes(value)
            ? existing.filter((v) => v !== value)
            : [...existing, value];
          return { ...prev, [currentQuestion.id]: next };
        });
      }
    },
    [currentQuestion]
  );

  const handleTextChange = useCallback(
    (value: string) => {
      if (!currentQuestion) return;
      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: value }));
    },
    [currentQuestion]
  );

  // -------------------------------------------------------------------------
  // Navigation
  // -------------------------------------------------------------------------

  const handleNext = useCallback(() => {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((i) => i + 1);
    } else {
      submitAnswers();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIdx, questions.length]);

  const handleSkip = useCallback(() => {
    // Clear any partial answer for this question
    if (currentQuestion) {
      setAnswers((prev) => {
        const copy = { ...prev };
        delete copy[currentQuestion.id];
        return copy;
      });
    }
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((i) => i + 1);
    } else {
      submitAnswers();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIdx, questions.length, currentQuestion]);

  // -------------------------------------------------------------------------
  // Submit
  // -------------------------------------------------------------------------

  const submitAnswers = useCallback(async () => {
    setPhase('submitting');

    // Build payload — only questions that have answers
    const payload = questions
      .filter((q) => {
        const a = answers[q.id];
        if (!a) return false;
        if (Array.isArray(a)) return a.length > 0;
        return typeof a === 'string' && a.trim().length > 0;
      })
      .map((q) => ({
        questionId: q.id,
        answer: answers[q.id],
      }));

    if (payload.length === 0) {
      // Nothing to save — just close
      onClose();
      return;
    }

    try {
      const res = await fetch('/api/onboarding/answers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: payload }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to save');
      }

      const data = await res.json();
      setNewScore(data.newScore ?? 0);
      setScoreDelta(data.scoreDelta ?? 0);
      setPhase('success');
      onComplete?.(data.newScore ?? 0);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save');
      setPhase('error');
    }
  }, [questions, answers, onClose, onComplete]);

  // -------------------------------------------------------------------------
  // Render gate
  // -------------------------------------------------------------------------

  if (!isOpen) return null;

  // -------------------------------------------------------------------------
  // Chip helper
  // -------------------------------------------------------------------------

  const isChipSelected = (value: string): boolean => {
    if (!currentAnswer) return false;
    if (Array.isArray(currentAnswer)) return currentAnswer.includes(value);
    return currentAnswer === value;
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
              Loading questions...
            </p>
          </div>
        )}

        {/* ─── Questions ─── */}
        {phase === 'questions' && currentQuestion && (
          <div className="p-6">
            {/* Progress bar */}
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                Question {currentIdx + 1} of {questions.length}
              </span>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                aria-label="Close"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 mb-6">
              <div
                className="bg-indigo-500 h-1.5 rounded-full transition-all duration-300"
                style={{
                  width: `${((currentIdx + 1) / questions.length) * 100}%`,
                }}
              />
            </div>

            {/* Question */}
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
              {currentQuestion.title}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
              {currentQuestion.prompt}
            </p>

            {/* Answer area */}
            {(currentQuestion.type === 'single_select' ||
              currentQuestion.type === 'multi_select') && (
              <div className="flex flex-wrap gap-2 mb-6">
                {currentQuestion.options?.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleSelectChip(opt.value)}
                    className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                      isChipSelected(opt.value)
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:border-indigo-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {currentQuestion.type === 'text_short' && (
              <div className="mb-6">
                <input
                  type="text"
                  value={(currentAnswer as string) || ''}
                  onChange={(e) => handleTextChange(e.target.value)}
                  placeholder="Type your answer..."
                  className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>
            )}

            {/* Hint for multi-select */}
            {currentQuestion.type === 'multi_select' && (
              <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">
                Select all that apply
              </p>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between">
              <button
                onClick={handleSkip}
                className="text-sm text-gray-500 dark:text-gray-400 hover:underline"
              >
                Skip
              </button>
              <button
                onClick={handleNext}
                className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
              >
                {currentIdx < questions.length - 1 ? 'Next' : 'Finish'}
              </button>
            </div>
          </div>
        )}

        {/* ─── Submitting ─── */}
        {phase === 'submitting' && (
          <div className="p-10 text-center">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
            <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
              Saving your answers...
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
                Score +{scoreDelta}
              </p>
            )}
            <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mb-4">
              {newScore}/100
            </p>
            <div className="flex flex-col items-center gap-3">
              {jobRecordId ? (
                <button
                  onClick={onClose}
                  className="inline-flex items-center px-5 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
                >
                  Regenerate for this job
                </button>
              ) : (
                <>
                  {pathname !== '/app/new' && (
                    <Link
                      href="/app/new"
                      onClick={onClose}
                      className="inline-flex items-center px-5 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
                    >
                      Generate a better CV now
                    </Link>
                  )}
                  <button
                    onClick={onClose}
                    className="text-sm text-gray-500 dark:text-gray-400 hover:underline"
                  >
                    {pathname === '/app/new' ? 'Continue' : 'Close'}
                  </button>
                </>
              )}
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
