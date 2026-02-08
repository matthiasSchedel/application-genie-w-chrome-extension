'use client';

import { useState } from 'react';

interface ProfileLink {
  label: string;
  url: string;
}

interface ProfileData {
  full_name: string | null;
  phone: string | null;
  location: string | null;
  profile_image_url: string | null;
  links: ProfileLink[];
  preferred_template: string;
  user_context: string | null;
}

type PlanName = 'FREE' | 'STANDARD' | 'PREMIUM';

interface SettingsFormProps {
  initialProfile: ProfileData;
  userEmail: string;
  initialPlan?: PlanName;
}

const PLANS: { id: PlanName; name: string; description: string; features: string[] }[] = [
  {
    id: 'FREE',
    name: 'Free',
    description: 'Basic CV generation with standard features.',
    features: [
      'Standard tailored CV generation',
      'Onboarding knowledge applied',
      '2 PDF templates',
    ],
  },
  {
    id: 'STANDARD',
    name: 'Standard',
    description: 'Enhanced generation with guidance preferences.',
    features: [
      'Everything in Free',
      'Guidance preferences applied to every CV',
      'Priority emphasis on your achievements & skills',
    ],
  },
  {
    id: 'PREMIUM',
    name: 'Premium',
    description: 'Full-featured generation with all extras.',
    features: [
      'Everything in Standard',
      'Advanced template options (coming soon)',
      'Application constraint handling',
    ],
  },
];

const TEMPLATES = [
  {
    id: 'DEFAULT_MODERN',
    name: 'Default Modern',
    description:
      'Clean, modern layout with accent colors, section icons, and a two-column header. Great for most roles.',
  },
  {
    id: 'COMPACT_PRO',
    name: 'Compact Pro',
    description:
      'Dense, content-focused layout optimized for extensive experience. Smaller fonts, tighter spacing.',
  },
];

export default function SettingsForm({
  initialProfile,
  userEmail,
  initialPlan = 'FREE',
}: SettingsFormProps) {
  const [fullName, setFullName] = useState(initialProfile.full_name || '');
  const [phone, setPhone] = useState(initialProfile.phone || '');
  const [location, setLocation] = useState(initialProfile.location || '');
  const [links, setLinks] = useState<ProfileLink[]>(
    initialProfile.links || []
  );
  const [template, setTemplate] = useState(
    initialProfile.preferred_template || 'DEFAULT_MODERN'
  );
  const [userContext, setUserContext] = useState(
    initialProfile.user_context || ''
  );
  const [plan, setPlan] = useState<PlanName>(initialPlan);
  const [planSaving, setPlanSaving] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const handlePlanChange = async (newPlan: PlanName) => {
    setPlan(newPlan);
    setPlanSaving(true);
    try {
      const res = await fetch('/api/plan', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: newPlan }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Plan update failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Plan update failed');
      setPlan(initialPlan); // revert
    } finally {
      setPlanSaving(false);
    }
  };

  const handleAddLink = () => {
    setLinks([...links, { label: '', url: '' }]);
  };

  const handleRemoveLink = (index: number) => {
    setLinks(links.filter((_, i) => i !== index));
  };

  const handleLinkChange = (
    index: number,
    field: 'label' | 'url',
    value: string
  ) => {
    const updated = [...links];
    updated[index] = { ...updated[index], [field]: value };
    setLinks(updated);
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSaved(false);

    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName || null,
          phone: phone || null,
          location: location || null,
          links: links.filter((l) => l.label && l.url),
          preferred_template: template,
          user_context: userContext || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Save failed');
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Contact Information */}
      <section className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Contact Information
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
          This information appears in your generated CV header.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Matthias Schedel"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Email
            </label>
            <input
              type="email"
              value={userEmail}
              disabled
              title="Email address (managed by authentication)"
              className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 text-sm cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Phone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+49 176 ..."
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Location
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="67435 Neustadt · Remote"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Links */}
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Links
          </label>
          {links.map((link, i) => (
            <div key={i} className="flex gap-2 mb-2">
              <input
                type="text"
                value={link.label}
                onChange={(e) => handleLinkChange(i, 'label', e.target.value)}
                placeholder="LinkedIn"
                className="w-32 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <input
                type="url"
                value={link.url}
                onChange={(e) => handleLinkChange(i, 'url', e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <button
                type="button"
                onClick={() => handleRemoveLink(i)}
                className="px-3 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-sm"
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={handleAddLink}
            className="text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-medium"
          >
            + Add link
          </button>
        </div>
      </section>

      {/* CV Template */}
      <section className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          CV Template
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
          Choose the default template for newly generated CVs. You can also
          switch templates on individual job pages.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTemplate(t.id)}
              className={`text-left p-4 rounded-lg border-2 transition-all ${
                template === t.id
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20'
                  : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <div
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                    template === t.id
                      ? 'border-indigo-500'
                      : 'border-gray-300 dark:border-gray-500'
                  }`}
                >
                  {template === t.id && (
                    <div className="w-2 h-2 rounded-full bg-indigo-500" />
                  )}
                </div>
                <span className="font-medium text-sm text-gray-900 dark:text-white">
                  {t.name}
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 ml-6">
                {t.description}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Subscription Plan */}
      <section className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Subscription Plan
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
          Select your plan tier. This is a simulated subscription &mdash; no
          payment required.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {PLANS.map((p) => (
            <button
              key={p.id}
              type="button"
              disabled={planSaving}
              onClick={() => handlePlanChange(p.id)}
              className={`text-left p-4 rounded-lg border-2 transition-all ${
                plan === p.id
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20'
                  : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
              } ${planSaving ? 'opacity-50' : ''}`}
            >
              <div className="flex items-center gap-2 mb-1">
                <div
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                    plan === p.id
                      ? 'border-indigo-500'
                      : 'border-gray-300 dark:border-gray-500'
                  }`}
                >
                  {plan === p.id && (
                    <div className="w-2 h-2 rounded-full bg-indigo-500" />
                  )}
                </div>
                <span className="font-medium text-sm text-gray-900 dark:text-white">
                  {p.name}
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 ml-6 mb-2">
                {p.description}
              </p>
              <ul className="ml-6 space-y-1">
                {p.features.map((f, i) => (
                  <li
                    key={i}
                    className="text-xs text-gray-600 dark:text-gray-400 flex items-start gap-1"
                  >
                    <span className="text-green-500 mt-0.5">&#10003;</span>
                    {f}
                  </li>
                ))}
              </ul>
            </button>
          ))}
        </div>
      </section>

      {/* Positioning Context */}
      <section className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
          Positioning Context
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
          This context is used to position you for roles. It guides the AI on
          how to frame your experience and which aspects to emphasize.
        </p>

        <textarea
          value={userContext}
          onChange={(e) => setUserContext(e.target.value)}
          rows={4}
          placeholder="e.g. Staff-level platform engineer with startup leadership background. Emphasize cloud architecture, data pipeline design, and hands-on technical leadership over management-only experience."
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-y"
        />

        <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
          Tip: Be specific about your target seniority, domain focus, and
          what makes you distinctive. This is injected into the generation
          prompt for every CV.
        </p>
      </section>

      {/* Save */}
      <div className="flex items-center gap-4">
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
        {saved && (
          <span className="text-sm text-green-600 dark:text-green-400 font-medium">
            Settings saved successfully!
          </span>
        )}
        {error && (
          <span className="text-sm text-red-600 dark:text-red-400">
            {error}
          </span>
        )}
      </div>
    </div>
  );
}
