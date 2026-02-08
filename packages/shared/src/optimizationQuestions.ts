/**
 * Hyper-fast optimization preferences questionnaire.
 *
 * 6 questions, mostly one-tap chip selects, completable in 20-40 seconds.
 * Each question maps directly to a field in optimization_prefs.
 */

import type { OptimizationPrefs } from './schemas/user-profile';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type OptQuestionType = 'single_select' | 'multi_select';

export interface OptQuestionOption {
  label: string;
  value: string;
}

export interface OptQuestion {
  id: string;
  /** Step number shown in progress (1-based) */
  step: number;
  title: string;
  prompt: string;
  type: OptQuestionType;
  options: OptQuestionOption[];
  /** Field(s) in OptimizationPrefs this question writes to */
  field: keyof OptimizationPrefs;
  /** Default pre-selected value(s) */
  defaultValue: string | string[];
  /** Max selections for multi_select */
  maxSelections?: number;
  /** Whether the user can skip this question */
  skippable: boolean;
}

/**
 * Compound step: one step that contains two sub-questions.
 * Used for Q6 (work style + compensation).
 */
export interface OptCompoundQuestion {
  id: string;
  step: number;
  title: string;
  compound: true;
  skippable: boolean;
  parts: {
    id: string;
    prompt: string;
    type: OptQuestionType;
    options: OptQuestionOption[];
    field: keyof OptimizationPrefs;
    defaultValue: string[];
    maxSelections?: number;
  }[];
}

export type OptQuestionItem = OptQuestion | OptCompoundQuestion;

export function isCompoundQuestion(
  q: OptQuestionItem
): q is OptCompoundQuestion {
  return 'compound' in q && q.compound === true;
}

// ---------------------------------------------------------------------------
// Question catalog
// ---------------------------------------------------------------------------

export const OPTIMIZATION_QUESTIONS: OptQuestionItem[] = [
  // Q1 — Primary goal (required, single select)
  {
    id: 'primaryGoal',
    step: 1,
    title: 'Your primary goal',
    prompt: 'What are you optimizing for most right now?',
    type: 'single_select',
    options: [
      { label: 'Cash \uD83D\uDCB0', value: 'cash' },
      { label: 'Growth \uD83D\uDCC8', value: 'growth' },
      { label: 'Learning \uD83E\uDDE0', value: 'learning' },
      { label: 'Stability \uD83E\uDDF1', value: 'stability' },
      { label: 'Impact \uD83C\uDF0D', value: 'impact' },
      { label: 'Flexibility \uD83D\uDD4A\uFE0F', value: 'flexibility' },
    ],
    field: 'primaryGoal',
    defaultValue: 'growth',
    skippable: false,
  },

  // Q2 — Secondary goals (optional, multi select, max 2)
  {
    id: 'secondaryGoals',
    step: 2,
    title: 'Secondary goals',
    prompt: 'Pick up to 2 secondary goals',
    type: 'multi_select',
    options: [
      { label: 'Cash \uD83D\uDCB0', value: 'cash' },
      { label: 'Growth \uD83D\uDCC8', value: 'growth' },
      { label: 'Learning \uD83E\uDDE0', value: 'learning' },
      { label: 'Stability \uD83E\uDDF1', value: 'stability' },
      { label: 'Impact \uD83C\uDF0D', value: 'impact' },
      { label: 'Flexibility \uD83D\uDD4A\uFE0F', value: 'flexibility' },
    ],
    field: 'secondaryGoals',
    defaultValue: [],
    maxSelections: 2,
    skippable: true,
  },

  // Q3 — Role orientation (single select)
  {
    id: 'roleOrientation',
    step: 3,
    title: 'Role type',
    prompt: 'What kind of role do you want?',
    type: 'single_select',
    options: [
      { label: 'Individual contributor', value: 'ic' },
      { label: 'Leadership', value: 'leadership' },
      { label: 'Hybrid', value: 'hybrid' },
    ],
    field: 'roleOrientation',
    defaultValue: 'hybrid',
    skippable: false,
  },

  // Q4 — Risk tolerance (single select)
  {
    id: 'riskTolerance',
    step: 4,
    title: 'Risk tolerance',
    prompt: 'How much risk are you ok with?',
    type: 'single_select',
    options: [
      { label: 'Low', value: 'low' },
      { label: 'Medium', value: 'medium' },
      { label: 'High', value: 'high' },
    ],
    field: 'riskTolerance',
    defaultValue: 'medium',
    skippable: false,
  },

  // Q5 — Time horizon (single select)
  {
    id: 'timeHorizon',
    step: 5,
    title: 'Time horizon',
    prompt: 'When do you want the best outcome?',
    type: 'single_select',
    options: [
      { label: 'Now (urgent)', value: 'now' },
      { label: '3 months', value: '3mo' },
      { label: '6 months', value: '6mo' },
      { label: '12+ months', value: '12mo+' },
    ],
    field: 'timeHorizon',
    defaultValue: '6mo',
    skippable: false,
  },

  // Q6 — Work style + compensation (compound step)
  {
    id: 'workAndComp',
    step: 6,
    title: 'Work style & compensation',
    compound: true,
    skippable: true,
    parts: [
      {
        id: 'workStyle',
        prompt: 'Where do you want to work?',
        type: 'multi_select',
        options: [
          { label: 'Remote', value: 'remote' },
          { label: 'Hybrid', value: 'hybrid' },
          { label: 'Onsite', value: 'onsite' },
        ],
        field: 'workStyle',
        defaultValue: ['remote', 'hybrid'],
      },
      {
        id: 'compensationPreference',
        prompt: 'What compensation matters most?',
        type: 'multi_select',
        options: [
          { label: 'Cash', value: 'cash' },
          { label: 'Equity', value: 'equity' },
          { label: 'Bonus', value: 'bonus' },
        ],
        field: 'compensationPreference',
        defaultValue: ['cash'],
      },
    ],
  },
];

export const TOTAL_OPTIMIZATION_STEPS = OPTIMIZATION_QUESTIONS.length;

// ---------------------------------------------------------------------------
// Goal → Emphasis map (used in CV generation prompts)
// ---------------------------------------------------------------------------

export const GOAL_EMPHASIS_MAP: Record<string, string> = {
  cash: 'Emphasize business impact, revenue generation, ROI, cost savings, and negotiation anchors. Highlight quantifiable financial outcomes.',
  growth:
    'Emphasize scope expansion, leadership, scaling teams/systems, career trajectory, and progressive responsibility.',
  learning:
    'Emphasize adaptability, breadth of technologies, curiosity, fast ramp-up, and diverse project experience.',
  stability:
    'Emphasize reliability, process improvement, compliance, long-term improvements, and consistent delivery.',
  impact:
    'Emphasize mission alignment, user outcomes, meaningful projects, and measurable positive change.',
  flexibility:
    'Emphasize autonomy, async collaboration, self-direction, remote-first work, and outcome-driven delivery.',
};

export const ROLE_EMPHASIS_MAP: Record<string, string> = {
  ic: 'Frame accomplishments from an individual contributor perspective: deep technical expertise, hands-on execution, and craft excellence.',
  leadership:
    'Frame accomplishments from a leadership perspective: team building, mentoring, strategic planning, and organizational impact.',
  hybrid:
    'Balance technical depth with leadership impact. Show ability to both execute and lead.',
};

// ---------------------------------------------------------------------------
// Helper: Build a structured summary string from prefs
// ---------------------------------------------------------------------------

export function buildOptimizationPrefsSummary(
  prefs: Partial<OptimizationPrefs>
): string {
  const parts: string[] = [];

  if (prefs.primaryGoal) {
    parts.push(`primary=${prefs.primaryGoal}`);
  }
  if (prefs.secondaryGoals && prefs.secondaryGoals.length > 0) {
    parts.push(`secondary=[${prefs.secondaryGoals.join(',')}]`);
  }
  if (prefs.roleOrientation) {
    parts.push(`role=${prefs.roleOrientation}`);
  }
  if (prefs.riskTolerance) {
    parts.push(`risk=${prefs.riskTolerance}`);
  }
  if (prefs.timeHorizon) {
    parts.push(`horizon=${prefs.timeHorizon}`);
  }
  if (prefs.workStyle) {
    const ws = prefs.workStyle;
    const styles = [
      ws.remote && 'remote',
      ws.hybrid && 'hybrid',
      ws.onsite && 'onsite',
    ].filter(Boolean);
    if (styles.length > 0) parts.push(`workstyle=${styles.join('+')}`);
    if (ws.travel && ws.travel !== 'none') parts.push(`travel=${ws.travel}`);
  }
  if (prefs.compensationPreference) {
    const cp = prefs.compensationPreference;
    const comps = [
      cp.cash && 'cash',
      cp.equity && 'equity',
      cp.bonus && 'bonus',
    ].filter(Boolean);
    if (comps.length > 0) parts.push(`comp=${comps.join('+')}`);
  }

  if (parts.length === 0) return '';
  return `Optimization prefs: ${parts.join(', ')}.`;
}

/**
 * Build goal-specific emphasis instructions for the generation prompt.
 */
export function buildGoalEmphasisInstructions(
  prefs: Partial<OptimizationPrefs>
): string {
  const lines: string[] = [];

  if (prefs.primaryGoal && GOAL_EMPHASIS_MAP[prefs.primaryGoal]) {
    lines.push(
      `PRIMARY GOAL (${prefs.primaryGoal}): ${GOAL_EMPHASIS_MAP[prefs.primaryGoal]}`
    );
  }

  if (prefs.secondaryGoals) {
    for (const g of prefs.secondaryGoals) {
      if (GOAL_EMPHASIS_MAP[g]) {
        lines.push(`SECONDARY GOAL (${g}): ${GOAL_EMPHASIS_MAP[g]}`);
      }
    }
  }

  if (prefs.roleOrientation && ROLE_EMPHASIS_MAP[prefs.roleOrientation]) {
    lines.push(
      `ROLE ORIENTATION (${prefs.roleOrientation}): ${ROLE_EMPHASIS_MAP[prefs.roleOrientation]}`
    );
  }

  return lines.join('\n');
}
