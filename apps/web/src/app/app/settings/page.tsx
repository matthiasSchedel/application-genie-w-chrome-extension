import { createClient } from '@/lib/supabase/server';
import SettingsForm from './settings-form';
import type { PlanName } from '@application-genie/shared';

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Fetch or auto-create profile
  let { data: profile } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('user_id', user!.id)
    .single();

  if (!profile) {
    const { data: newProfile } = await supabase
      .from('user_profiles')
      .insert({
        user_id: user!.id,
        full_name: user!.user_metadata?.full_name || null,
      })
      .select('*')
      .single();
    profile = newProfile;
  }

  // Fetch or auto-create plan
  let { data: planRow } = await supabase
    .from('user_plan')
    .select('plan')
    .eq('user_id', user!.id)
    .single();

  if (!planRow) {
    const { data: newPlan } = await supabase
      .from('user_plan')
      .insert({ user_id: user!.id, plan: 'FREE' })
      .select('plan')
      .single();
    planRow = newPlan;
  }

  const currentPlan = (planRow?.plan as PlanName) || 'FREE';

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
        Settings
      </h1>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-8">
        Configure your profile, preferred CV template, and positioning context.
      </p>
      <SettingsForm
        initialProfile={profile || {
          full_name: null,
          phone: null,
          location: null,
          profile_image_url: null,
          links: [],
          preferred_template: 'DEFAULT_MODERN',
          user_context: null,
        }}
        userEmail={user!.email || ''}
        initialPlan={currentPlan}
      />
    </div>
  );
}
