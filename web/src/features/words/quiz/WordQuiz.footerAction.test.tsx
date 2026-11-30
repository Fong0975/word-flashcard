import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { act } from 'react';

import { Word } from '../../../types/api';
import { FamiliarityLevel } from '../../../types/base';
import { apiService } from '../../../lib/api';

import { WordQuiz } from './WordQuiz';

// Companion to WordQuiz.test.tsx, split out to stay under the project's
// max-lines limit. Covers the "Show Answer" action reported for the page
// footer.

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

  it('reports Show Answer only during the question stage and clears it on unmount', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiService, 'getRandomWords').mockResolvedValue([buildWord()]);
    const onNextAction = vi.fn();

    const { unmount } = render(
      <WordQuiz
        selectedFamiliarity={[FamiliarityLevel.GREEN]}
        questionCount={1}
        onQuizComplete={noop}
        onBackToHome={noop}
        onNextAction={onNextAction}
      />,
    );

    expect(onNextAction).toHaveBeenLastCalledWith(null);

    await screen.findByRole('heading', { name: 'apple' });
    await waitFor(() =>
      expect(onNextAction).toHaveBeenLastCalledWith(
        expect.objectContaining({ label: 'Show Answer', disabled: false }),
      ),
    );
    expect(
      screen.queryByRole('button', { name: 'Show Answer' }),
    ).not.toBeInTheDocument();

    act(() => onNextAction.mock.lastCall?.[0].onClick());
    await waitFor(() => expect(onNextAction).toHaveBeenLastCalledWith(null));

    await user.click(screen.getByRole('button', { name: 'Previous' }));
    await waitFor(() =>
      expect(onNextAction).toHaveBeenLastCalledWith(
        expect.objectContaining({ label: 'Show Answer' }),
      ),
    );

    unmount();
    expect(onNextAction).toHaveBeenLastCalledWith(null);
  });
});
