import React from 'react';

import {
  FAMILIARITY_LABELS,
  FamiliarityLevel,
  getFamiliarityDisplayColors,
} from '../constants';

const CATEGORY_ORDER = [
  FamiliarityLevel.RED,
  FamiliarityLevel.YELLOW,
  FamiliarityLevel.GREEN,
] as const;

interface CategoryCountInputsProps {
  categoryInputs: Record<FamiliarityLevel, string>;
  categoryCounts: Record<FamiliarityLevel, number>;
  onChange: (level: FamiliarityLevel, value: string) => void;
  maxCount: number;
  allZero: boolean;
}

export const CategoryCountInputs: React.FC<CategoryCountInputsProps> = ({
  categoryInputs,
  categoryCounts,
  onChange,
  maxCount,
  allZero,
}) => (
  <div>
    <label className='mb-3 block text-sm font-medium text-gray-700 dark:text-gray-300'>
      Words per Category
    </label>
    <div className='space-y-3'>
      {CATEGORY_ORDER.map(level => (
        <div key={level} className='flex items-center gap-3'>
          <div
            className={`h-4 w-4 shrink-0 rounded-full ${getFamiliarityDisplayColors(level).dot}`}
          />
          <span className='flex-1 text-sm text-gray-700 dark:text-gray-300'>
            {FAMILIARITY_LABELS[level]}
          </span>
          <input
            type='number'
            min={0}
            max={maxCount}
            value={categoryInputs[level]}
            onChange={e => onChange(level, e.target.value)}
            className='glass-input w-20 [appearance:textfield] px-2 py-2 text-center text-sm [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'
          />
        </div>
      ))}
    </div>
    <div className='mt-3 flex items-center gap-3 border-t border-gray-200 pt-3 dark:border-gray-700'>
      <div className='h-4 w-4 shrink-0' />
      <span className='flex-1 text-sm font-medium text-gray-700 dark:text-gray-300'>
        Total
      </span>
      <div className='w-20 text-center text-sm font-semibold text-gray-900 tabular-nums dark:text-white'>
        {Object.values(categoryCounts).reduce((a, b) => a + b, 0)}
      </div>
    </div>
    <p className='mt-2 text-xs text-gray-500 dark:text-gray-400'>
      Set a category to 0 to skip it.
    </p>
    {allZero && (
      <p className='text-error mt-2 text-sm'>
        Please set at least one category count greater than 0.
      </p>
    )}
  </div>
);
