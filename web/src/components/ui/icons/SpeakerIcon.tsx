import React from 'react';

import { ICON_PATHS } from './iconPaths';

interface SpeakerIconProps {
  /** Size utilities for this usage, e.g. `h-4 w-4`. */
  className: string;
}

/** Decorative outline speaker used by the pronunciation controls. */
export const SpeakerIcon: React.FC<SpeakerIconProps> = ({ className }) => (
  <svg
    aria-hidden='true'
    className={className}
    fill='none'
    viewBox='0 0 24 24'
    stroke='currentColor'
    strokeWidth={1.5}
    strokeLinecap='round'
    strokeLinejoin='round'
  >
    <path d={ICON_PATHS.speaker} />
  </svg>
);
