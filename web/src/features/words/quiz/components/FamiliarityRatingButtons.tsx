import React from 'react';

import { FamiliarityLevel } from '../../../../types/base';
import {
  FAMILIARITY_LABELS,
  getFamiliarityDisplayColors,
} from '../../../shared/constants/familiarity';

export interface FamiliarityRatingButtonsProps {
  onSelect: (level: FamiliarityLevel) => void;
  disabled?: boolean;
  loadingLevel?: FamiliarityLevel | null;
}

/** Per-level classes, in display order. */
const RATING_STYLES = [
  {
    level: FamiliarityLevel.RED,
    button:
      'focus-ring-danger border-red-200 bg-red-50 hover:bg-red-100 dark:border-red-700 dark:bg-red-900/20 dark:hover:bg-red-900/30',
    label: 'text-red-700 dark:text-red-400',
    spinner: 'border-red-600',
  },
  {
    level: FamiliarityLevel.YELLOW,
    button:
      'focus-ring-warning border-yellow-200 bg-yellow-50 hover:bg-yellow-100 dark:border-yellow-700 dark:bg-yellow-900/20 dark:hover:bg-yellow-900/30',
    label: 'text-yellow-700 dark:text-yellow-400',
    spinner: 'border-yellow-600',
  },
  {
    level: FamiliarityLevel.GREEN,
    button:
      'focus-ring-success border-green-200 bg-green-50 hover:bg-green-100 dark:border-green-700 dark:bg-green-900/20 dark:hover:bg-green-900/30',
    label: 'text-green-700 dark:text-green-400',
    spinner: 'border-green-600',
  },
] as const;

/**
 * The three familiarity ratings in one equal-width row. Each button stacks its
 * dot above the label at phone width, places them side by side from `sm`, and
 * scales both up from `lg`.
 */
export const FamiliarityRatingButtons: React.FC<
  FamiliarityRatingButtonsProps
> = ({ onSelect, disabled, loadingLevel }) => (
  <div className='grid grid-cols-3 gap-2 sm:gap-3 lg:gap-4'>
    {RATING_STYLES.map(({ level, button, label, spinner }) => (
      <button
        key={level}
        onClick={() => onSelect(level)}
        disabled={disabled}
        className={`flex flex-col items-center justify-center gap-1 rounded-lg border-2 px-1 py-2 transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:flex-row sm:gap-2 sm:py-3 lg:py-4 ${button}`}
      >
        {loadingLevel === level ? (
          <div
            role='status'
            aria-label='Loading'
            className={`h-4 w-4 animate-spin rounded-full border-b-2 ${spinner}`}
          ></div>
        ) : (
          <>
            <span
              aria-hidden='true'
              className={`h-4 w-4 shrink-0 rounded-full lg:h-5 lg:w-5 ${getFamiliarityDisplayColors(level).dot}`}
            ></span>
            <span
              className={`text-xs font-medium sm:text-sm lg:text-base ${label}`}
            >
              {FAMILIARITY_LABELS[level]}
            </span>
          </>
        )}
      </button>
    ))}
  </div>
);
