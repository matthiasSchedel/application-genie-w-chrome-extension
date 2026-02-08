/**
 * Deterministic micro-question catalog for the "2-minute boost" flow.
 *
 * Each question maps to a completeness dimension and provides an
 * `applyAnswer` function that returns a structured user_context patch.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type MicroQuestionType = 'single_select' | 'multi_select' | 'text_short';

export interface MicroQuestionOption {
  label: string;
  value: string;
}

export interface ApplyAnswerResult {
  /** String to append to user_profiles.user_context */
  userContextAppend: string;
  /** Optional profile field updates (e.g. links) */
  profileFieldUpdates?: Record<string, unknown>;
}

export interface MicroQuestion {
  id: string;
  title: string;
  prompt: string;
  type: MicroQuestionType;
  options?: MicroQuestionOption[];
  /** Which completeness sub-dimension this question improves */
  dimension: string;
  /** Format an answer into a structured user_context patch */
  applyAnswer: (answer: string | string[]) => ApplyAnswerResult;
}

/**
 * Serialisable version of MicroQuestion (without the function).
 * This is what the API returns to the client.
 */
export interface MicroQuestionDTO {
  id: string;
  title: string;
  prompt: string;
  type: MicroQuestionType;
  options?: MicroQuestionOption[];
  dimension: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toDTO(q: MicroQuestion): MicroQuestionDTO {
  return {
    id: q.id,
    title: q.title,
    prompt: q.prompt,
    type: q.type,
    options: q.options,
    dimension: q.dimension,
  };
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatAnswer(answer: string | string[]): string {
  return Array.isArray(answer) ? answer.join(', ') : answer;
}

// ---------------------------------------------------------------------------
// Catalog
// ---------------------------------------------------------------------------

export const MICRO_QUESTIONS: MicroQuestion[] = [
  {
    id: 'role_focus',
    title: 'Role focus',
    prompt: 'What kind of roles are you targeting right now?',
    type: 'single_select',
    options: [
      { label: 'Staff / Lead Eng', value: 'Staff/Lead Eng' },
      { label: 'Senior Eng', value: 'Senior Eng' },
      { label: 'Solutions / SE', value: 'Solutions/SE' },
      { label: 'Data Eng', value: 'Data Eng' },
      { label: 'AdTech / Tracking', value: 'AdTech/Tracking' },
      { label: 'Product Eng', value: 'Product Eng' },
    ],
    dimension: 'role_focus',
    applyAnswer: (answer) => ({
      userContextAppend: `[${today()}] [Role focus]: ${formatAnswer(answer)}`,
    }),
  },
  {
    id: 'emphasis',
    title: 'Emphasis',
    prompt: 'What should your CV emphasize most?',
    type: 'multi_select',
    options: [
      { label: 'Architecture', value: 'Architecture' },
      { label: 'Business impact', value: 'Business impact' },
      { label: 'Leadership', value: 'Leadership' },
      { label: 'Hands-on execution', value: 'Hands-on execution' },
      { label: 'Data scale', value: 'Data scale' },
    ],
    dimension: 'emphasis',
    applyAnswer: (answer) => ({
      userContextAppend: `[${today()}] [Emphasis]: ${formatAnswer(answer)}`,
    }),
  },
  {
    id: 'tone',
    title: 'Tone',
    prompt: 'Tone preference?',
    type: 'single_select',
    options: [
      { label: 'Technical depth', value: 'Technical depth' },
      { label: 'Balanced', value: 'Balanced' },
      { label: 'Business impact', value: 'Business impact' },
    ],
    dimension: 'tone',
    applyAnswer: (answer) => ({
      userContextAppend: `[${today()}] [Tone]: ${formatAnswer(answer)}`,
    }),
  },
  {
    id: 'achievements',
    title: 'Top achievements',
    prompt: 'Name 1–2 wins you want highlighted',
    type: 'text_short',
    dimension: 'achievements',
    applyAnswer: (answer) => ({
      userContextAppend: `[${today()}] [Achievements]: ${formatAnswer(answer)}`,
    }),
  },
  {
    id: 'constraints',
    title: 'Constraints',
    prompt: 'Any constraints for jobs?',
    type: 'multi_select',
    options: [
      { label: 'Remote only', value: 'Remote only' },
      { label: 'Hybrid ok', value: 'Hybrid ok' },
      { label: 'Onsite ok', value: 'Onsite ok' },
      { label: 'Location: Germany/EU', value: 'Location: Germany/EU' },
      { label: 'Location: US', value: 'Location: US' },
      { label: 'Travel ok', value: 'Travel ok' },
    ],
    dimension: 'constraints',
    applyAnswer: (answer) => ({
      userContextAppend: `[${today()}] [Constraints]: ${formatAnswer(answer)}`,
    }),
  },
  {
    id: 'links_priority',
    title: 'Links priority',
    prompt: 'Which profiles matter most?',
    type: 'multi_select',
    options: [
      { label: 'LinkedIn', value: 'LinkedIn' },
      { label: 'GitHub', value: 'GitHub' },
      { label: 'Personal site', value: 'Personal site' },
      { label: 'Portfolio', value: 'Portfolio' },
    ],
    dimension: 'links_priority',
    applyAnswer: (answer) => ({
      userContextAppend: `[${today()}] [Links priority]: ${formatAnswer(answer)}`,
    }),
  },
];

// ---------------------------------------------------------------------------
// Exports / helpers for API usage
// ---------------------------------------------------------------------------

/** All dimension IDs in the catalog */
export const MICRO_QUESTION_DIMENSIONS = MICRO_QUESTIONS.map((q) => q.dimension);

/** Look up a question by id */
export function getMicroQuestionById(id: string): MicroQuestion | undefined {
  return MICRO_QUESTIONS.find((q) => q.id === id);
}

/** Convert the full catalog to DTOs (safe to serialise) */
export function microQuestionsToDTOs(questions: MicroQuestion[]): MicroQuestionDTO[] {
  return questions.map(toDTO);
}

/**
 * Dimension markers used inside user_context text.
 * Used by the selection endpoint to detect which dimensions are already covered.
 */
export const DIMENSION_MARKERS: Record<string, string> = {
  role_focus: '[Role focus]',
  emphasis: '[Emphasis]',
  tone: '[Tone]',
  achievements: '[Achievements]',
  constraints: '[Constraints]',
  links_priority: '[Links priority]',
};

/**
 * Keyword-to-dimension map for job-text-based question prioritization.
 * When a job description contains one of these keywords, the corresponding
 * dimension is boosted so the micro-question is more likely to appear.
 */
export const JOB_KEYWORD_DIMENSION_MAP: Record<string, string[]> = {
  // role_focus
  staff: ['role_focus'],
  lead: ['role_focus'],
  senior: ['role_focus'],
  principal: ['role_focus'],
  // emphasis
  architecture: ['emphasis'],
  architect: ['emphasis'],
  leadership: ['emphasis'],
  'business impact': ['emphasis'],
  scale: ['emphasis'],
  'data pipeline': ['emphasis'],
  // tone
  'technical depth': ['tone'],
  'customer-facing': ['tone'],
  stakeholder: ['tone'],
  // constraints
  remote: ['constraints'],
  hybrid: ['constraints'],
  onsite: ['constraints'],
  'on-site': ['constraints'],
  relocation: ['constraints'],
  // links_priority
  github: ['links_priority'],
  portfolio: ['links_priority'],
  'open source': ['links_priority'],
  linkedin: ['links_priority'],
};
