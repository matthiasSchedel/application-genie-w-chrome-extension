import React from 'react';
import type { TemplateProps } from './types';
import { DefaultModernDocument } from './default-modern';
import { CompactProDocument } from './compact-pro';
import type { TemplateName } from '@application-genie/shared';

export type { TemplateProps } from './types';

/**
 * Registry mapping template names to their React-PDF document components.
 */
export const TEMPLATE_REGISTRY: Record<
  TemplateName,
  React.FC<TemplateProps>
> = {
  DEFAULT_MODERN: DefaultModernDocument,
  COMPACT_PRO: CompactProDocument,
};

/**
 * Get a template component by name, defaulting to DEFAULT_MODERN.
 */
export function getTemplate(
  name?: string
): React.FC<TemplateProps> {
  if (name && name in TEMPLATE_REGISTRY) {
    return TEMPLATE_REGISTRY[name as TemplateName];
  }
  return TEMPLATE_REGISTRY.DEFAULT_MODERN;
}
