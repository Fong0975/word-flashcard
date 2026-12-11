import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Routes, Route } from 'react-router-dom';

import { Word } from '../../types/api';
import { FamiliarityLevel } from '../../types/base';
import { TestMemoryRouter } from '../../test-utils/TestMemoryRouter';

import { WordCard } from './WordCard';

const buildWord = (overrides: Partial<Word> = {}): Word => ({
  id: 1,
  word: 'apple',
  familiarity: FamiliarityLevel.GREEN,
  reminder: null,
  count_practise: 2,
  definitions: [
    {
      id: 1,
      definition: 'a fruit',
      examples: [],
      notes: '',
      part_of_speech: 'noun',
      phonetics: {},
    },
  ],
  ...overrides,
});

const renderWithRouter = (word: Word) =>
  render(
    <TestMemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path='/' element={<WordCard index={1} word={word} />} />
        <Route path='/word/:wordText' element={<div>Word detail page</div>} />
      </Routes>
    </TestMemoryRouter>,
  );

describe('WordCard', () => {
  it('renders the word and definition/practice counts', () => {
    renderWithRouter(buildWord());
    expect(screen.getByText('apple')).toBeInTheDocument();
    expect(screen.getByText(/1 definition/)).toBeInTheDocument();
    expect(screen.getByText(/2 practises/)).toBeInTheDocument();
  });

  it('uses singular phrasing for one practice', () => {
    renderWithRouter(buildWord({ count_practise: 1 }));
    expect(screen.getByText(/1 practise\b/)).toBeInTheDocument();
  });

  it.each([
    [FamiliarityLevel.GREEN, 'glass-glow-green'],
    [FamiliarityLevel.YELLOW, 'glass-glow-yellow'],
    [FamiliarityLevel.RED, 'glass-glow-red'],
  ] as const)(
    'shows a vertical glass familiarity band for %s',
    (familiarity, expected) => {
      renderWithRouter(buildWord({ familiarity }));

      expect(screen.getByTestId('familiarity-bar')).toHaveClass(
        'glass-glow-bar',
        'shrink-0',
        expected,
      );
    },
  );

  it('navigates to the word detail page when clicked', async () => {
    const user = userEvent.setup();
    renderWithRouter(buildWord({ word: 'apple' }));

    await user.click(screen.getByText('apple'));
    expect(screen.getByText('Word detail page')).toBeInTheDocument();
  });
});
