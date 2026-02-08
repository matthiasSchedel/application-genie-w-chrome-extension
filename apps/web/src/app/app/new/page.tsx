'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import ContextWarningBanner from '@/app/app/components/context-warning-banner';
import MicroQuestionsModal from '@/app/app/components/micro-questions-modal';

export default function NewJobPage() {
  const router = useRouter();
  const [url, setUrl] = useState('');
  const [pageTitle, setPageTitle] = useState('');
  const [jobText, setJobText] = useState('');
  const [status, setStatus] = useState<
    'idle' | 'generating' | 'success' | 'error'
  >('idle');
  const [error, setError] = useState('');
  const [questionsOpen, setQuestionsOpen] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!url.trim() || !jobText.trim()) {
      setError('URL and job text are required');
      return;
    }

    setStatus('generating');
    setError('');

    try {
      const res = await fetch('/api/cv/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: url.trim(),
          pageTitle: pageTitle.trim() || undefined,
          jobText: jobText.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Generation failed');
      }

      setStatus('success');

      // Redirect to job detail page
      router.push(`/app/job/${data.jobRecordId}`);
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Generation failed');
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <ContextWarningBanner onOpenQuestions={() => setQuestionsOpen(true)} />
      <MicroQuestionsModal
        isOpen={questionsOpen}
        onClose={() => setQuestionsOpen(false)}
      />

      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
        Generate Tailored CV
      </h2>
      <p className="text-gray-600 dark:text-gray-400 mb-8">
        Paste a job posting below and we&apos;ll generate a tailored CV based on
        your reference CV. This will match your experience to the job
        requirements.
      </p>

      <form
        onSubmit={handleGenerate}
        className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 space-y-6"
      >
        {/* URL */}
        <div>
          <label
            htmlFor="job-url"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
          >
            Job Posting URL <span className="text-red-500">*</span>
          </label>
          <input
            id="job-url"
            type="url"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/jobs/senior-engineer"
            className="block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400"
          />
        </div>

        {/* Page Title */}
        <div>
          <label
            htmlFor="page-title"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
          >
            Page Title{' '}
            <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <input
            id="page-title"
            type="text"
            value={pageTitle}
            onChange={(e) => setPageTitle(e.target.value)}
            placeholder="Senior Software Engineer at Acme Corp"
            className="block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400"
          />
        </div>

        {/* Job Text */}
        <div>
          <label
            htmlFor="job-text"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
          >
            Job Description Text <span className="text-red-500">*</span>
          </label>
          <textarea
            id="job-text"
            required
            rows={12}
            value={jobText}
            onChange={(e) => setJobText(e.target.value)}
            placeholder="Paste the full job description here..."
            className="block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 resize-y"
          />
          <p className="mt-1 text-xs text-gray-400">
            {jobText.length.toLocaleString()} characters
            {jobText.length > 15000 && ' (will be truncated to 15,000)'}
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="rounded-md bg-red-50 dark:bg-red-900/20 p-4">
            <p className="text-sm text-red-800 dark:text-red-300">{error}</p>
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={status === 'generating'}
          className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {status === 'generating' ? (
            <span className="flex items-center gap-2">
              <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
              Generating tailored CV...
            </span>
          ) : (
            'Generate Tailored CV PDF'
          )}
        </button>

        {status === 'generating' && (
          <p className="text-center text-sm text-gray-500 dark:text-gray-400">
            This may take 15-30 seconds. The AI is analyzing the job posting and
            tailoring your CV...
          </p>
        )}
      </form>
    </div>
  );
}
