import type { TailoredCvOutput, UserProfile } from '@application-genie/shared';

/**
 * Props passed to every PDF template component.
 */
export interface TemplateProps {
  data: TailoredCvOutput;
  profile?: Pick<
    UserProfile,
    'full_name' | 'phone' | 'location' | 'profile_image_url' | 'links'
  >;
}
