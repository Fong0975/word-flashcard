import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Word } from '../../../types/api';
import { FamiliarityLevel } from '../../../types/base';
import { apiService } from '../../../lib/api';
import { FAMILIARITY_LABELS } from '../../shared/constants/familiarity';

import { clickShowAnswer, WordQuizWithFooter } from './wordQuizTestHelpers';

const RED_LABEL = FAMILIARITY_LABELS[FamiliarityLevel.RED];
const GREEN_LABEL = FAMILIARITY_LABELS[FamiliarityLevel.GREEN];

// Companion to WordQuiz.test.tsx, split out to stay under the project's
// max-lines limit. Covers the quiz_session_id sent with each familiarity
// submission, in particular that resubmitting an already-answered word
// after navigating back reuses the same session id.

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

describe('WordQuiz quiz_session_id', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends the same quiz_session_id when resubmitting a familiarity after navigating back', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiService, 'getRandomWords').mockResolvedValue([
      buildWord({ id: 1, word: 'apple' }),
      buildWord({ id: 2, word: 'banana' }),
    ]);
    const updateSpy = vi
      .spyOn(apiService, 'updateWordFields')
      .mockResolvedValue(buildWord());

    render(
      <WordQuizWithFooter
        selectedFamiliarity={[FamiliarityLevel.GREEN]}
        questionCount={2}
        onQuizComplete={noop}
        onBackToHome={noop}
      />,
    );

    await screen.findByRole('heading', { name: 'apple' });
    await clickShowAnswer(user);
    await user.click(screen.getByRole('button', { name: GREEN_LABEL }));

    await screen.findByRole('heading', { name: 'banana' });
    await user.click(screen.getByRole('button', { name: 'Previous' }));
    await screen.findByRole('heading', { name: 'apple' });
    await user.click(screen.getByRole('button', { name: RED_LABEL }));

    await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(2));

    const firstSessionId = updateSpy.mock.calls[0][1].quiz_session_id;
    const secondSessionId = updateSpy.mock.calls[1][1].quiz_session_id;

    expect(firstSessionId).toEqual(expect.any(String));
    expect(secondSessionId).toBe(firstSessionId);
  });
});
