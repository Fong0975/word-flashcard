import React from 'react';

import { WordSearchScope } from '../../hooks/useWords';

interface SearchScopeToggleProps {
  value: WordSearchScope;
  onChange: (value: WordSearchScope) => void;
}

const SCOPE_LABELS: Record<WordSearchScope, string> = {
  all: 'All fields',
  word: 'Word only',
};

/**
 * Button docked at the right edge of the search input that switches a keyword
 * search between all fields (word, definitions, notes) and the word itself.
 * The chevrons mark it as a switch; the fixed width keeps the input from
 * shifting when the label changes.
 */
export const SearchScopeToggle: React.FC<SearchScopeToggleProps> = ({
  value,
  onChange,
}) => {
  const next: WordSearchScope = value === 'all' ? 'word' : 'all';

  return (
    <button
      type='button'
      onClick={() => onChange(next)}
      className='glass-hover-fill focus-ring flex h-full w-24 cursor-pointer items-center justify-center gap-1.5 text-xs font-medium whitespace-nowrap text-gray-700 focus-visible:ring-inset dark:text-gray-200'
      aria-label={`Search scope: ${SCOPE_LABELS[value]}`}
      title={`Search in: ${SCOPE_LABELS[value]}. Click to switch to ${SCOPE_LABELS[next]}.`}
    >
      {SCOPE_LABELS[value]}
      <svg
        className='h-3.5 w-3.5 shrink-0'
        fill='none'
        viewBox='0 0 24 24'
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
