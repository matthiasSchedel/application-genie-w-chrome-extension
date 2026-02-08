'use client';

import { useRouter } from 'next/navigation';
import OptimizationPrefsModal from '../components/optimization-prefs-modal';

/**
 * /app/preferences — Standalone page that renders the optimization
 * preferences modal in "always-open" mode. Closing navigates back
 * to the dashboard.
 */
export default function PreferencesPage() {
  const router = useRouter();

  const handleClose = () => {
    router.push('/app');
  };

  return (
    <div className="px-4 py-6 sm:px-0">
      <OptimizationPrefsModal
        isOpen={true}
        onClose={handleClose}
        onComplete={() => {
          // After save the modal shows success screen;
          // the close button/CTA will navigate away.
        }}
      />
    </div>
  );
}
