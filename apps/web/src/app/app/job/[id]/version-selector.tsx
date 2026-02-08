'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';

interface VersionEntry {
  id: string;
  version: number;
  created_at: string;
}

interface VersionSelectorProps {
  versions: VersionEntry[];
  currentCvId: string;
  jobId: string;
}

export default function VersionSelector({
  versions,
  currentCvId,
  jobId,
}: VersionSelectorProps) {
  const router = useRouter();
  const pathname = usePathname();

  if (versions.length <= 1) {
    return null; // No selector needed for single version
  }

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedCvId = e.target.value;
    // Navigate with the version query param
    router.push(`${pathname}?v=${selectedCvId}`);
  };

  return (
    <div className="flex items-center gap-3">
      <label
        htmlFor="version-select"
        className="text-sm font-medium text-gray-700 dark:text-gray-300"
      >
        Version:
      </label>
      <select
        id="version-select"
        value={currentCvId}
        onChange={handleChange}
        className="block w-auto rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-1.5 text-sm text-gray-900 dark:text-white shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
      >
        {versions.map((v) => (
          <option key={v.id} value={v.id}>
            Version {v.version} ({new Date(v.created_at).toLocaleDateString()})
          </option>
        ))}
      </select>
    </div>
  );
}
