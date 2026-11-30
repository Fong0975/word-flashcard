import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { act } from 'react';

import { Word } from '../../../types/api';
import { FamiliarityLevel } from '../../../types/base';
import { apiService } from '../../../lib/api';

import { WordQuiz } from './WordQuiz';

// Companion to WordQuiz.test.tsx, split out to stay under the project's
// max-lines limit. Covers the controls reported for the page footer.

const buildWord = (overrides: Partial<Word> = {}): Word => ({
  id: 1,
  word: 'apple',
  familiarity: FamiliarityLevel.GREEN,
  reminder: null,
  count_practise: 0,
  definitions: [],
  ...overrides,
});

const noop = () => {};

describe('WordQuiz footer action', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports the controls matching each stage and clears them on unmount', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiService, 'getRandomWords').mockResolvedValue([buildWord()]);
    const onFooterChange = vi.fn();
    const showAnswerContent = expect.objectContaining({
      type: 'showAnswer',
      action: expect.objectContaining({
        label: 'Show Answer',
        disabled: false,
      }),
    });

    const { unmount } = render(
      <WordQuiz
        selectedFamiliarity={[FamiliarityLevel.GREEN]}
        questionCount={1}
        onQuizComplete={noop}
        onBackToHome={noop}
        onFooterChange={onFooterChange}
      />,
    );

    expect(onFooterChange).toHaveBeenLastCalledWith(null);

    await screen.findByRole('heading', { name: 'apple' });
    await waitFor(() =>
      expect(onFooterChange).toHaveBeenLastCalledWith(showAnswerContent),
    );
    expect(
      screen.queryByRole('button', { name: 'Show Answer' }),
    ).not.toBeInTheDocument();

    act(() => onFooterChange.mock.lastCall?.[0].action.onClick());
    await waitFor(() =>
      expect(onFooterChange).toHaveBeenLastCalledWith({
        type: 'rating',
        rating: {
          onSelect: expect.any(Function),
          disabled: false,
          loadingLevel: null,
        },
      }),
    );

    await user.click(screen.getByRole('button', { name: 'Previous' }));
    await waitFor(() =>
      expect(onFooterChange).toHaveBeenLastCalledWith(showAnswerContent),
    );

    unmount();
    expect(onFooterChange).toHaveBeenLastCalledWith(null);
  });
});
