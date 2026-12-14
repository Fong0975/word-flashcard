import React from 'react';

import { ICON_PATHS, IconName } from './iconPaths';

export type StatusIconTone = 'neutral' | 'error' | 'warning' | 'success';

interface StatusIconProps {
  /** Which outline icon to draw. */
  name: IconName;
  /** Color role of the icon; defaults to a neutral secondary text color. */
  tone?: StatusIconTone;
  /** Extra spacing utilities for this usage, e.g. `mb-4`. */
  className?: string;
  /** Draws the icon twice as large, without the round glass chip behind it. */
  plain?: boolean;
}

const TONE_CLASSES: Record<StatusIconTone, string> = {
  neutral: 'text-gray-600 dark:text-gray-300',
  error: 'text-error',
  warning: 'text-yellow-700 dark:text-yellow-400',
  success: 'text-green-700 dark:text-green-400',
};

/**
 * Illustration for empty, error and result screens: an outline icon centered
 * in a round glass chip unless `plain` is set. Decorative (`aria-hidden`); the
 * screen's title and message carry the meaning.
 */
export const StatusIcon: React.FC<StatusIconProps> = ({
  name,
  tone = 'neutral',
  className = '',
  plain = false,
}) => (
  <div
    data-testid='status-icon'
    aria-hidden='true'
    className={`mx-auto flex h-16 w-16 items-center justify-center ${plain ? '' : 'glass-panel-card rounded-full'} ${TONE_CLASSES[tone]} ${className}`}
  >
    <svg
      className={plain ? 'h-16 w-16' : 'h-8 w-8'}
      fill='none'
      viewBox='0 0 24 24'
      strokeWidth={1.5}
      stroke='currentColor'
      strokeLinecap='round'
      strokeLinejoin='round'
    >
      <path data-testid={`status-icon-${name}`} d={ICON_PATHS[name]} />
    </svg>
  </div>
);
