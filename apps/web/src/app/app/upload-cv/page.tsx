'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function UploadCvPage() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<
    'idle' | 'uploading' | 'extracting' | 'generating-questions' | 'success' | 'error'
  >('idle');
  const [message, setMessage] = useState('');
  const [hasOnboarding, setHasOnboarding] = useState(false);

  const handleUpload = async () => {
    if (!file) return;

    setStatus('uploading');
    setMessage('Uploading PDF...');

    try {
      const formData = new FormData();
      formData.append('file', file);

      setStatus('extracting');
      setMessage('Uploading & extracting text from PDF...');

      const res = await fetch('/api/cv/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Upload failed');
      }

      setStatus('generating-questions');
      setMessage('Generating onboarding questions from your CV...');

      // Trigger onboarding question generation
      try {
        const onboardingRes = await fetch('/api/onboarding/generate', {
          method: 'POST',
        });
        if (onboardingRes.ok) {
          setHasOnboarding(true);
        }
      } catch {
        // Non-critical: onboarding generation failed, continue
      }

      setStatus('success');
      setMessage(
        `Reference CV saved! Extracted ${data.textLength.toLocaleString()} characters of text.`
      );
      setFile(null);
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof Error ? err.message : 'Upload failed');
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
        Upload Reference CV
      </h2>
      <p className="text-gray-600 dark:text-gray-400 mb-8">
        Upload your reference CV as a PDF. This will be used as the base for
        generating tailored CVs for specific job postings. You can replace it at
        any time.
      </p>

      <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        {/* File Input */}
        <div className="mb-6">
          <label
            htmlFor="cv-file"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
          >
            Choose PDF file
          </label>
          <input
            id="cv-file"
            type="file"
            accept="application/pdf"
            onChange={(e) => {
              setFile(e.target.files?.[0] || null);
              setStatus('idle');
              setMessage('');
            }}
            className="block w-full text-sm text-gray-500 dark:text-gray-400
              file:mr-4 file:py-2 file:px-4
              file:rounded-lg file:border-0
              file:text-sm file:font-semibold
              file:bg-indigo-50 file:text-indigo-700
              dark:file:bg-indigo-900/30 dark:file:text-indigo-400
              hover:file:bg-indigo-100 dark:hover:file:bg-indigo-900/50
              cursor-pointer"
          />
          {file && (
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Selected: {file.name} ({(file.size / 1024).toFixed(1)} KB)
            </p>
          )}
        </div>

        {/* Upload Button */}
        <button
          onClick={handleUpload}
          disabled={!file || status === 'uploading' || status === 'extracting' || status === 'generating-questions'}
          className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {status === 'uploading' || status === 'extracting' || status === 'generating-questions'
            ? 'Processing...'
            : 'Upload Reference CV'}
        </button>

        {/* Status Messages */}
        {(status === 'extracting' || status === 'generating-questions') && (
          <div className="mt-4 flex items-center gap-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600" />
            <p className="text-sm text-indigo-600 dark:text-indigo-400">
              {message}
            </p>
          </div>
        )}

        {status === 'success' && (
          <div className="mt-4 space-y-3">
            <div className="rounded-md bg-green-50 dark:bg-green-900/20 p-4">
              <div className="flex items-center gap-2">
                <span className="text-green-600 dark:text-green-400 text-lg">
                  &#10003;
                </span>
                <p className="text-sm text-green-800 dark:text-green-300">
                  {message}
                </p>
              </div>
            </div>
            {hasOnboarding && (
              <Link
                href="/app/onboarding"
                className="block w-full text-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
              >
                Answer Onboarding Questions
              </Link>
            )}
          </div>
        )}

        {status === 'error' && (
          <div className="mt-4 rounded-md bg-red-50 dark:bg-red-900/20 p-4">
            <p className="text-sm text-red-800 dark:text-red-300">{message}</p>
          </div>
        )}
      </div>
    </div>
  );
}
