import { SearchScope } from '../hooks/useSearchScope';

interface SearchScopeToggleProps<TNarrow extends string> {
  value: SearchScope<TNarrow>;
  /** Value of the narrow scope, e.g. `word`. */
  narrowScope: TNarrow;
  /** Label of the narrow scope, e.g. "Word only". */
  narrowLabel: string;
  onChange: (value: SearchScope<TNarrow>) => void;
}

const ALL_FIELDS_LABEL = 'All fields';

/**
 * Button docked at the right edge of a search input that switches a keyword
 * search between all fields and one narrow scope. The chevrons mark it as a
 * switch. Both labels share one grid cell, so the width fits the longer label
 * and stays the same when the label changes.
 */
export const SearchScopeToggle = <TNarrow extends string>({
  value,
  narrowScope,
  narrowLabel,
  onChange,
}: SearchScopeToggleProps<TNarrow>) => {
  const isAll = value === 'all';
  const currentLabel = isAll ? ALL_FIELDS_LABEL : narrowLabel;
  const nextLabel = isAll ? narrowLabel : ALL_FIELDS_LABEL;

  return (
    <button
      type='button'
      onClick={() => onChange(isAll ? narrowScope : 'all')}
      className='glass-hover-fill focus-ring flex h-full cursor-pointer items-center justify-center gap-1.5 px-3 text-xs font-medium whitespace-nowrap text-gray-700 focus-visible:ring-inset dark:text-gray-200'
      aria-label={`Search scope: ${currentLabel}`}
      title={`Search in: ${currentLabel}. Click to switch to ${nextLabel}.`}
    >
      <span className='grid text-center'>
        <span className='col-start-1 row-start-1'>{currentLabel}</span>
        <span className='invisible col-start-1 row-start-1' aria-hidden='true'>
          {nextLabel}
        </span>
      </span>
      <svg
        className='h-3.5 w-[0.55rem] shrink-0'
        fill='none'
        viewBox='7 4 10 16'
        strokeWidth='2'
        stroke='currentColor'
        strokeLinecap='round'
        strokeLinejoin='round'
        aria-hidden='true'
      >
        <path d='M8 9l4-4 4 4M16 15l-4 4-4-4' />
      </svg>
    </button>
  );
};
