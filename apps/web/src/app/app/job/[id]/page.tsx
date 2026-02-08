import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import type {
  TailoredCvOutput,
  OptimizationStrategy,
  QualityChecks,
} from '@application-genie/shared';
import RegenerateButton from './regenerate-button';
import TemplateSwitcher from './template-switcher';
import CollapsiblePanel from './collapsible-panel';
import ImprovePanel from './improve-panel';
import VersionSelector from './version-selector';
import ChangesPanel from './changes-panel';

export default async function JobDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ v?: string }>;
}) {
  const { id } = await params;
  const { v: selectedCvId } = await searchParams;
  const supabase = await createClient();

  // Fetch job record
  const { data: jobRecord, error: jobError } = await supabase
    .from('job_records')
    .select('*')
    .eq('id', id)
    .single();

  if (jobError || !jobRecord) {
    notFound();
  }

  // Fetch ALL generated CVs for this job (for version list)
  const { data: allVersions } = await supabase
    .from('generated_cvs')
    .select('id, version, created_at, summary_json')
    .eq('job_record_id', id)
    .order('version', { ascending: true });

  const versionList = (allVersions || []).map((v) => ({
    id: v.id as string,
    version: (v.version as number) || 1,
    created_at: v.created_at as string,
  }));

  // Determine which version to display
  const latestCv = allVersions && allVersions.length > 0
    ? allVersions[allVersions.length - 1]
    : null;

  const generatedCv = selectedCvId
    ? allVersions?.find((v) => v.id === selectedCvId) || latestCv
    : latestCv;

  const isLatestVersion = generatedCv?.id === latestCv?.id;

  // Find previous version for the changes panel
  const currentVersionIdx = allVersions
    ? allVersions.findIndex((v) => v.id === generatedCv?.id)
    : -1;
  const prevCv = currentVersionIdx > 0 ? allVersions![currentVersionIdx - 1] : null;

  const summaryJson = generatedCv?.summary_json as TailoredCvOutput | null;
  const relevance = summaryJson?.relevance;
  const optimization = summaryJson?.optimization as OptimizationStrategy | undefined;
  const qualityChecks = summaryJson?.qualityChecks as QualityChecks | undefined;
  const matchBreakdown = (jobRecord.result_json as Record<string, unknown>)
    ?.matchBreakdown as
    | { mustHaveSkills: number; responsibilities: number; seniorityFit: number; keywords: number }
    | undefined;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Back link */}
      <Link
        href="/app/history"
        className="inline-flex items-center text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 mb-6"
      >
        &larr; Back to History
      </Link>

      {/* Header */}
      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              {jobRecord.page_title || 'Untitled Job'}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {jobRecord.domain} &middot;{' '}
              {new Date(jobRecord.created_at).toLocaleDateString()}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {summaryJson?.fitScore != null && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400">
                Fit: {summaryJson.fitScore}/10
              </span>
            )}
            {summaryJson?.matchScore != null && (
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${
                  summaryJson.matchScore >= 70
                    ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                    : summaryJson.matchScore >= 40
                      ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                      : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                }`}
              >
                {summaryJson.matchScore}% match
              </span>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-wrap gap-3 items-center">
          {generatedCv && (
            <a
              href={`/api/cv/download/${generatedCv.id}`}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
            >
              Download Tailored CV PDF
            </a>
          )}
          <a
            href={jobRecord.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
          >
            Open Original URL
          </a>
          <RegenerateButton
            url={jobRecord.url}
            pageTitle={jobRecord.page_title}
            jobText={jobRecord.job_text}
            jobRecordId={jobRecord.id}
          />
        </div>

        {/* Version Selector + Template Switcher */}
        <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700 flex flex-wrap items-center gap-4">
          {versionList.length > 1 && generatedCv && (
            <VersionSelector
              versions={versionList}
              currentCvId={generatedCv.id}
              jobId={id}
            />
          )}
          {generatedCv && (
            <TemplateSwitcher
              generatedCvId={generatedCv.id}
              currentTemplate={summaryJson?.templateUsed}
            />
          )}
        </div>
      </div>

      {/* Improve Panel — only on latest version */}
      {generatedCv && isLatestVersion && (
        <ImprovePanel
          jobRecordId={id}
          url={jobRecord.url}
          pageTitle={jobRecord.page_title}
          jobText={jobRecord.job_text}
        />
      )}

      {/* Changes Panel — when there's a previous version */}
      {generatedCv && prevCv && (
        <ChangesPanel cvId={generatedCv.id} prevCvId={prevCv.id} />
      )}

      {/* Score Breakdown */}
      {matchBreakdown && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mb-6">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
            Match Score Breakdown
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <ScoreBar
              label="Must-Have Skills"
              value={matchBreakdown.mustHaveSkills}
              weight="50%"
            />
            <ScoreBar
              label="Responsibilities"
              value={matchBreakdown.responsibilities}
              weight="30%"
            />
            <ScoreBar
              label="Seniority Fit"
              value={matchBreakdown.seniorityFit}
              weight="10%"
            />
            <ScoreBar
              label="Keywords"
              value={matchBreakdown.keywords}
              weight="10%"
            />
          </div>
        </div>
      )}

      {/* CV Preview */}
      {summaryJson && (
        <div className="space-y-6">
          {/* Summary */}
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              {summaryJson.targetRoleTitle}
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              {summaryJson.summary}
            </p>
          </div>

          {/* Skills */}
          {summaryJson.skills.length > 0 && (
            <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                Top Skills
              </h3>
              <div className="flex flex-wrap gap-2">
                {summaryJson.skills.map((skill, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Notes for User */}
          {summaryJson.notesForUser.length > 0 && (
            <div className="bg-amber-50 dark:bg-amber-900/20 shadow rounded-lg p-6">
              <h3 className="text-sm font-semibold text-amber-800 dark:text-amber-300 mb-3">
                Notes & Suggestions
              </h3>
              <ul className="list-disc list-inside space-y-1">
                {summaryJson.notesForUser.map((note, i) => (
                  <li
                    key={i}
                    className="text-sm text-amber-700 dark:text-amber-400"
                  >
                    {note}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* ═══════ Part 6 Panels (collapsed by default) ═══════ */}

          {/* Fit Analysis Panel */}
          {optimization && (
            <CollapsiblePanel
              title="Fit Analysis"
              badge={
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                    optimization.fitScore >= 7
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                      : optimization.fitScore >= 5
                        ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                        : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                  }`}
                >
                  {optimization.fitScore}/10
                </span>
              }
            >
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                {optimization.fitScoreRationale}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Strengths */}
                {optimization.strengths.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-green-700 dark:text-green-400 uppercase tracking-wide mb-2">
                      Strengths
                    </h4>
                    <ul className="space-y-1">
                      {optimization.strengths.map((s, i) => (
                        <li key={i} className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-1.5">
                          <span className="text-green-500 mt-0.5">+</span>
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Gaps */}
                {optimization.gaps.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-red-700 dark:text-red-400 uppercase tracking-wide mb-2">
                      Gaps
                    </h4>
                    <ul className="space-y-1">
                      {optimization.gaps.map((g, i) => (
                        <li key={i} className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-1.5">
                          <span className="text-red-500 mt-0.5">-</span>
                          {g}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Bridgeable */}
                {optimization.bridgeable.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide mb-2">
                      Bridgeable
                    </h4>
                    <ul className="space-y-1">
                      {optimization.bridgeable.map((b, i) => (
                        <li key={i} className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-1.5">
                          <span className="text-amber-500 mt-0.5">~</span>
                          {b}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Dealbreakers */}
                {optimization.dealbreakers.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-red-800 dark:text-red-300 uppercase tracking-wide mb-2">
                      Dealbreakers
                    </h4>
                    <ul className="space-y-1">
                      {optimization.dealbreakers.map((d, i) => (
                        <li key={i} className="text-sm text-red-700 dark:text-red-400 flex items-start gap-1.5">
                          <span className="mt-0.5">!!</span>
                          {d}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </CollapsiblePanel>
          )}

          {/* Optimization Strategy Panel */}
          {optimization && (
            <CollapsiblePanel title="Optimization Strategy">
              <div className="space-y-4">
                {/* Positioning Narrative */}
                <div>
                  <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">
                    Opening Strategy
                  </h4>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {optimization.positioningNarrative.openingStrategy}
                  </p>
                </div>

                {optimization.positioningNarrative.titleAdjustment && (
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">
                      Title Adjustment
                    </h4>
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      {optimization.positioningNarrative.titleAdjustment}
                    </p>
                  </div>
                )}

                {/* Tech Stack Highlight */}
                {optimization.positioningNarrative.techStackHighlight.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                      Tech Stack to Emphasize
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {optimization.positioningNarrative.techStackHighlight.map((tech, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Salary Recommendation */}
                {optimization.salaryRecommendation && (
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">
                      Salary Recommendation
                    </h4>
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      {optimization.salaryRecommendation.rangeLow != null &&
                      optimization.salaryRecommendation.rangeHigh != null
                        ? `${optimization.salaryRecommendation.currency || '$'}${optimization.salaryRecommendation.rangeLow.toLocaleString()} - ${optimization.salaryRecommendation.currency || '$'}${optimization.salaryRecommendation.rangeHigh.toLocaleString()}`
                        : 'Range not available'}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {optimization.salaryRecommendation.reasoning}
                    </p>
                  </div>
                )}
              </div>
            </CollapsiblePanel>
          )}

          {/* Quality Checks Panel */}
          {qualityChecks && (
            <CollapsiblePanel
              title="Quality Checks"
              badge={
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                    qualityChecks.finalQualityScore >= 8
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                      : qualityChecks.finalQualityScore >= 6
                        ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                        : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                  }`}
                >
                  Quality: {qualityChecks.finalQualityScore}/10
                </span>
              }
            >
              <div className="space-y-4">
                {/* Summary stats */}
                <div className="flex gap-4 text-sm">
                  <span className="text-gray-600 dark:text-gray-400">
                    Refinement iterations:{' '}
                    <strong className="text-gray-900 dark:text-white">
                      {qualityChecks.refinementIterations}
                    </strong>
                  </span>
                  <span className="text-gray-600 dark:text-gray-400">
                    Issues found:{' '}
                    <strong className="text-gray-900 dark:text-white">
                      {qualityChecks.critiqueFeedback.length}
                    </strong>
                  </span>
                </div>

                {/* Flagged Bullets */}
                {qualityChecks.flaggedBullets.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                      Flagged Bullets
                    </h4>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {qualityChecks.flaggedBullets.map((fb, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-2 p-2 rounded-lg bg-gray-50 dark:bg-gray-700/50"
                        >
                          <span
                            className={`flex-shrink-0 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                              fb.severity === 'CRITICAL'
                                ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400'
                                : fb.severity === 'WARNING'
                                  ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400'
                                  : 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400'
                            }`}
                          >
                            {fb.severity}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {fb.issue}
                            </p>
                            <p className="text-xs text-gray-700 dark:text-gray-300 mt-0.5 line-clamp-2">
                              &ldquo;{fb.bullet}&rdquo;
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Critique Feedback */}
                {qualityChecks.critiqueFeedback.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                      All Feedback
                    </h4>
                    <div className="space-y-1.5 max-h-60 overflow-y-auto">
                      {qualityChecks.critiqueFeedback.map((fb, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-2 p-2 rounded bg-gray-50 dark:bg-gray-700/50"
                        >
                          <span
                            className={`flex-shrink-0 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                              fb.severity === 'CRITICAL'
                                ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400'
                                : fb.severity === 'WARNING'
                                  ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400'
                                  : 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400'
                            }`}
                          >
                            {fb.severity}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-gray-700 dark:text-gray-300">
                              [{fb.section}{fb.index != null ? `[${fb.index}]` : ''}] {fb.issue}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                              Fix: {fb.suggestion}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CollapsiblePanel>
          )}

          {/* Relevance / Grounding Details */}
          {relevance && (
            <CollapsiblePanel title="Relevance Analysis">
              {/* Requirements summary */}
              <div className="mb-4">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                  Role: <strong>{relevance.requirements.roleTitle}</strong>{' '}
                  &middot; Seniority:{' '}
                  <strong>{relevance.requirements.seniority}</strong>
                </p>
              </div>

              {/* Grounding entries */}
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {relevance.grounding.map((entry, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 p-2 rounded-lg bg-gray-50 dark:bg-gray-700/50"
                  >
                    <div
                      className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold ${
                        entry.confidence >= 0.7
                          ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400'
                          : entry.confidence >= 0.4
                            ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400'
                            : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400'
                      }`}
                    >
                      {Math.round(entry.confidence * 100)}%
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {entry.requirement}
                      </p>
                      {entry.evidenceSnippets.length > 0 && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
                          Evidence: {entry.evidenceSnippets.join(' | ')}
                        </p>
                      )}
                      {entry.gapNote && (
                        <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                          Gap: {entry.gapNote}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CollapsiblePanel>
          )}

          {/* Experience Preview */}
          {summaryJson.experience.length > 0 && (
            <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">
                Experience (Preview)
              </h3>
              <div className="space-y-4">
                {summaryJson.experience.map((exp, i) => (
                  <div key={i}>
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">
                          {exp.company}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400 italic">
                          {exp.title}
                        </p>
                      </div>
                      <span className="text-xs text-gray-400">
                        {exp.dates}
                      </span>
                    </div>
                    <ul className="mt-1 space-y-0.5 ml-4">
                      {exp.bullets.slice(0, 3).map((bullet, j) => (
                        <li
                          key={j}
                          className="text-xs text-gray-500 dark:text-gray-400 list-disc"
                        >
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {!summaryJson && (
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 text-center">
          <p className="text-gray-500 dark:text-gray-400">
            No generated CV data available yet. Click &ldquo;Generate
            Again&rdquo; to create a tailored CV.
          </p>
        </div>
      )}
    </div>
  );
}

function ScoreBar({
  label,
  value,
  weight,
}: {
  label: string;
  value: number;
  weight: string;
}) {
  const color =
    value >= 70
      ? 'bg-green-500'
      : value >= 40
        ? 'bg-yellow-500'
        : 'bg-red-500';

  return (
    <div>
      <div className="flex justify-between mb-1">
        <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
          {label}
        </span>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {weight}
        </span>
      </div>
      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
        <div
          className={`h-2 rounded-full ${color}`}
          style={{ width: `${value}%` }}
        />
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 text-right">
        {value}%
      </p>
    </div>
  );
}
