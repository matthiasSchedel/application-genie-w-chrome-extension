import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';

export default async function HistoryPage() {
  const supabase = await createClient();

  const { data: jobRecords } = await supabase
    .from('job_records')
    .select(
      `
      id,
      url,
      page_title,
      domain,
      result_json,
      created_at,
      generated_cvs (id)
    `
    )
    .order('created_at', { ascending: false });

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Job Application History
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            All your tailored CV generations
          </p>
        </div>
        <Link
          href="/app/new"
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
        >
          + New Job
        </Link>
      </div>

      {jobRecords && jobRecords.length > 0 ? (
        <div className="space-y-3">
          {jobRecords.map((record) => {
            const resultJson = record.result_json as Record<string, unknown> | null;
            const matchScore = resultJson?.matchScore as number | undefined;
            const fitScore = resultJson?.fitScore as number | undefined;
            const hasGenerated =
              Array.isArray(record.generated_cvs) &&
              record.generated_cvs.length > 0;

            return (
              <Link
                key={record.id}
                href={`/app/job/${record.id}`}
                className="block bg-white dark:bg-gray-800 shadow rounded-lg p-5 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                        {record.page_title || 'Untitled Job'}
                      </h3>
                      {fitScore != null && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400">
                          Fit: {fitScore}/10
                        </span>
                      )}
                      {matchScore != null && (
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            matchScore >= 70
                              ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                              : matchScore >= 40
                                ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                                : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                          }`}
                        >
                          {matchScore}% match
                        </span>
                      )}
                      {hasGenerated && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400">
                          PDF ready
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                      <span>{record.domain}</span>
                      <span>&middot;</span>
                      <span>
                        {new Date(record.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <span className="ml-4 text-gray-400 dark:text-gray-500">
                    &rarr;
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12 bg-white dark:bg-gray-800 shadow rounded-lg">
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            No job applications yet.
          </p>
          <Link
            href="/app/new"
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
          >
            Generate your first tailored CV
          </Link>
        </div>
      )}
    </div>
  );
}
