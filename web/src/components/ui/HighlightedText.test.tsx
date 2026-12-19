import { render } from '@testing-library/react';

import { HighlightedText } from './HighlightedText';

describe('HighlightedText', () => {
  it.each([
    [
      'marks every occurrence ignoring case',
      'Apple and apple',
      'APPLE',
      ['Apple', 'apple'],
    ],
    ['marks nothing for an empty term', 'Apple', '', []],
    ['marks nothing when the term is absent', 'Apple', 'pear', []],
  ])('%s', (_name, text, term, expectedMarks) => {
    const { container } = render(
      <p>
        <HighlightedText text={text} term={term} />
      </p>,
    );

    const marks = Array.from(container.querySelectorAll('mark')).map(
      mark => mark.textContent,
    );
    expect(marks).toEqual(expectedMarks);
    expect(container.textContent).toBe(text);
  });
});
