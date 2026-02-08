import React from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import type { TailoredCvOutput, UserProfile } from '@application-genie/shared';
import { getTemplate } from './templates';

/**
 * Renders a tailored CV to a PDF buffer.
 *
 * @param data      The tailored CV JSON output from the LLM
 * @param template  Template name (DEFAULT_MODERN | COMPACT_PRO). Defaults to DEFAULT_MODERN.
 * @param profile   Optional user profile for contact info in the header.
 */
export async function renderCvPdf(
  data: TailoredCvOutput,
  template?: string,
  profile?: Pick<
    UserProfile,
    'full_name' | 'phone' | 'location' | 'profile_image_url' | 'links'
  >
): Promise<Buffer> {
  const TemplateComponent = getTemplate(template);
  const buffer = await renderToBuffer(
    <TemplateComponent data={data} profile={profile} />
  );
  return Buffer.from(buffer);
}
