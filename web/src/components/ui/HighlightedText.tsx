import React from 'react';

import { splitByTerm } from '../../utils/textMatch';

interface HighlightedTextProps {
  text: string;
  /** Occurrences of this term (any letter case) are marked; empty marks nothing. */
  term: string;
}

/**
 * Renders `text` with every occurrence of `term` wrapped in a `<mark>`.
 * The mark keeps the surrounding text color, so it stays readable in both themes.
 */
export const HighlightedText: React.FC<HighlightedTextProps> = ({
  text,
  term,
}) => (
  <>
    {splitByTerm(text, term).map((segment, index) =>
      segment.isMatch ? (
        <mark
          key={index}
          className='rounded-xs bg-primary-200/80 px-0.5 text-inherit dark:bg-primary-400/30'
        >
          {segment.text}
        </mark>
      ) : (
        <React.Fragment key={index}>{segment.text}</React.Fragment>
      ),
    )}
  </>
);
