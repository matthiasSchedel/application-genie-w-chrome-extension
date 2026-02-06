import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { TailoredCvOutput } from '@application-genie/shared';
import RegenerateButton from './regenerate-button';

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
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

  // Fetch generated CV
  const { data: generatedCv } = await supabase
    .from('generated_cvs')
    .select('*')
    .eq('job_record_id', id)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  const summaryJson = generatedCv?.summary_json as TailoredCvOutput | null;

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

        {/* Action Buttons */}
        <div className="mt-6 flex flex-wrap gap-3">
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
      </div>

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
