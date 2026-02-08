'use client';

import { useState } from 'react';
import Link from 'next/link';
import MicroQuestionsModal from './micro-questions-modal';
import OptimizationPrefsModal from './optimization-prefs-modal';

interface NextBestAction {
  id: string;
  title: string;
  description: string;
  deepLink: string;
  estimatedTimeSec: number;
}

interface DashboardHeroProps {
  initialScore: number;
  initialNextBestAction: NextBestAction;
  hasOptimizationPrefs?: boolean;
  primaryGoal?: string | null;
}

/** IDs that should open the micro-questions modal instead of navigating */
const MICRO_MODAL_IDS = new Set(['answer-questions', 'improve-results']);

/** IDs that should open the optimization prefs modal */
const PREFS_MODAL_IDS = new Set(['set-preferences']);

function scoreColor(score: number) {
  if (score >= 70) return 'text-green-600 dark:text-green-400';
  if (score >= 40) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
}

function scoreBgColor(score: number) {
  if (score >= 70) return 'bg-green-50 dark:bg-green-900/20';
  if (score >= 40) return 'bg-amber-50 dark:bg-amber-900/20';
  return 'bg-red-50 dark:bg-red-900/20';
}

function scoreBarColor(score: number) {
  if (score >= 70) return 'bg-green-500';
  if (score >= 40) return 'bg-amber-500';
  return 'bg-red-500';
}

const GOAL_LABELS: Record<string, string> = {
  cash: 'Cash',
  growth: 'Growth',
  learning: 'Learning',
  stability: 'Stability',
  impact: 'Impact',
  flexibility: 'Flexibility',
};

export default function DashboardHero({
  initialScore,
  initialNextBestAction,
  hasOptimizationPrefs = false,
  primaryGoal = null,
}: DashboardHeroProps) {
  const [score, setScore] = useState(initialScore);
  const [nba, setNba] = useState(initialNextBestAction);
  const [microModalOpen, setMicroModalOpen] = useState(false);
  const [prefsModalOpen, setPrefsModalOpen] = useState(false);
  const [prefsSet, setPrefsSet] = useState(hasOptimizationPrefs);

  const opensMicroModal = MICRO_MODAL_IDS.has(nba.id);
  const opensPrefsModal = PREFS_MODAL_IDS.has(nba.id);

  const handleMicroComplete = (newScore: number) => {
    setScore(newScore);
    if (newScore >= 70) {
      setNba({
        id: 'generate-first-cv',
        title: 'Generate your first CV',
        description:
          'Paste a job posting and get a tailored CV in under 30 seconds.',
        deepLink: '/app/new',
        estimatedTimeSec: 30,
      });
    }
  };

  const handlePrefsComplete = (scoreDelta: number) => {
    setScore((prev) => Math.min(prev + scoreDelta, 100));
    setPrefsSet(true);
    // Update NBA to next action
    setNba({
      id: 'generate-first-cv',
      title: 'Generate your first CV',
      description:
        'Paste a job posting and get a tailored CV in under 30 seconds.',
      deepLink: '/app/new',
      estimatedTimeSec: 30,
    });
  };

  const handleNbaClick = () => {
    if (opensMicroModal) {
      setMicroModalOpen(true);
    } else if (opensPrefsModal) {
      setPrefsModalOpen(true);
    }
  };

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Context Score */}
        <div
          className={`${scoreBgColor(score)} rounded-xl p-6 flex items-center gap-6`}
        >
          <div className="flex-shrink-0">
            <span className={`text-5xl font-bold ${scoreColor(score)}`}>
              {score}
            </span>
            <span className="text-lg text-gray-400 dark:text-gray-500">
              /100
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Context Completeness
            </p>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
              <div
                className={`${scoreBarColor(score)} h-2.5 rounded-full transition-all`}
                style={{ width: `${score}%` }}
              />
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">
              {score >= 70
                ? 'Great context! Your tailored CVs will be highly relevant.'
                : 'Improve your score for better tailored CVs.'}
            </p>
          </div>
        </div>

        {/* Next Best Action */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-xl p-6 border-l-4 border-indigo-500">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-2">
            Next best action
          </p>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
            {nba.title}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
            {nba.description}
          </p>
          {opensMicroModal || opensPrefsModal ? (
            <button
              onClick={handleNbaClick}
              className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
            >
              {nba.title}
            </button>
          ) : (
            <Link
              href={nba.deepLink}
              className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
            >
              {nba.title}
            </Link>
          )}
        </div>
      </div>

      {/* Quick Preferences Card */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-xl p-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">
            {prefsSet ? '\u2705' : '\u2699\uFE0F'}
          </span>
          <div>
            <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
              Quick Preferences
            </h4>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {prefsSet && primaryGoal
                ? `Optimizing for: ${GOAL_LABELS[primaryGoal] || primaryGoal}`
                : 'Not set yet'}
            </p>
          </div>
        </div>
        <button
          onClick={() => setPrefsModalOpen(true)}
          className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-colors border border-indigo-300 dark:border-indigo-600 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20"
        >
          {prefsSet ? 'Update preferences' : 'Set preferences (30 seconds)'}
        </button>
      </div>

      <MicroQuestionsModal
        isOpen={microModalOpen}
        onClose={() => setMicroModalOpen(false)}
        onComplete={handleMicroComplete}
      />

      <OptimizationPrefsModal
        isOpen={prefsModalOpen}
        onClose={() => setPrefsModalOpen(false)}
        onComplete={handlePrefsComplete}
      />
    </>
  );
}
