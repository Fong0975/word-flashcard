import React, { ReactNode } from 'react';

interface EntityReviewSearchBarProps {
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onCompositionStart: () => void;
  onCompositionEnd: (event: React.CompositionEvent<HTMLInputElement>) => void;
  onClear: () => void;
  placeholder: string;
  quickFiltersContent?: ReactNode;
  /** When provided, a '+' button is rendered to the left of the clear button. */
  onAdd?: () => void;
  addLabel?: string;
  /**
   * Control docked at the input's right edge in its own section, set off by a
   * vertical divider (e.g. a search scope switch). It should fill the height.
   */
  inlineContent?: ReactNode;
}

/**
 * Right padding of the input, which keeps its text clear of the controls laid
 * over it. The classes are spelled out so Tailwind can see them. With
 * `inlineContent` the reserved width covers an inline section of up to 8rem
 * plus the buttons.
 */
const getInputPaddingClass = (hasAdd: boolean, hasInline: boolean): string => {
  if (hasInline) {
    return hasAdd ? 'pr-[12rem]' : 'pr-[10rem]';
  }
  return hasAdd ? 'pr-16' : 'pr-8';
};

const ICON_BUTTON_CLASS =
  'focus-ring flex h-6 w-6 items-center justify-center rounded-lg hover:text-gray-900 focus-visible:text-gray-900 dark:hover:text-gray-200 dark:focus-visible:text-gray-200';

export const EntityReviewSearchBar: React.FC<EntityReviewSearchBarProps> = ({
  value,
  onChange,
  onCompositionStart,
  onCompositionEnd,
  onClear,
  placeholder,
  quickFiltersContent,
  onAdd,
  addLabel = 'Add from search',
  inlineContent,
}) => (
  <div className='mb-6'>
    <div className='relative'>
      <div className='pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3'>
        <svg
          className='text-subtle h-5 w-5'
          fill='none'
          viewBox='0 0 24 24'
          strokeWidth='2'
          stroke='currentColor'
          aria-hidden='true'
        >
          <path
            strokeLinecap='round'
            strokeLinejoin='round'
            d='M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z'
          />
        </svg>
      </div>
      <input
        type='text'
        value={value}
        onChange={onChange}
        onCompositionStart={onCompositionStart}
        onCompositionEnd={onCompositionEnd}
        className={`glass-panel block w-full rounded-lg py-2 pl-10 ${getInputPaddingClass(Boolean(onAdd), Boolean(inlineContent))} leading-5 text-gray-900 placeholder-gray-500 focus:border-primary-400/70 focus:ring-2 focus:ring-primary-400/30 focus:outline-hidden sm:text-sm dark:text-white dark:placeholder-gray-400 dark:focus:border-primary-400/50 dark:focus:ring-primary-400/20`}
        placeholder={placeholder}
        aria-label={placeholder}
      />
      {(value || inlineContent) && (
        <div className='absolute inset-y-px right-px flex items-center'>
          <div
            className={`flex items-center gap-1 ${value ? (inlineContent ? 'pr-2' : 'pr-3') : ''}`}
          >
            {value && onAdd && (
              <button
                type='button'
                onClick={onAdd}
                className={`${ICON_BUTTON_CLASS} text-primary-600 dark:text-primary-300`}
                aria-label={addLabel}
                title={addLabel}
              >
                <svg
                  className='h-4 w-4'
                  fill='none'
                  viewBox='0 0 24 24'
                  strokeWidth='2'
                  stroke='currentColor'
                  aria-hidden='true'
                >
                  <path
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    d='M12 4.5v15m7.5-7.5h-15'
                  />
                </svg>
              </button>
            )}
            {value && (
              <button
                type='button'
                onClick={onClear}
                className={`${ICON_BUTTON_CLASS} text-supporting`}
                aria-label='Clear search'
              >
                <svg
                  className='h-4 w-4'
                  fill='none'
                  viewBox='0 0 24 24'
                  strokeWidth='2'
                  stroke='currentColor'
                >
                  <path
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    d='M6 18L18 6M6 6l12 12'
                  />
                </svg>
              </button>
            )}
          </div>
          {inlineContent && (
            <div className='flex h-full overflow-hidden rounded-r-lg border-l border-gray-300/70 dark:border-white/15'>
              {inlineContent}
            </div>
          )}
        </div>
      )}
    </div>
    {quickFiltersContent && <div className='mt-2'>{quickFiltersContent}</div>}
  </div>
);
