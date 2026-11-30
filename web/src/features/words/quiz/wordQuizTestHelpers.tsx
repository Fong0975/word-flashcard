import React, { useState } from 'react';
import { screen } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

import {
  QuizFooterActionButton,
  NextActionProps,
} from '../../shared/components/QuizFooterActionButton';

import { WordQuiz } from './WordQuiz';

/**
 * Renders `WordQuiz` together with the footer action it reports, standing in
 * for the footer `WordQuizPage` provides.
 */
export const WordQuizWithFooter: React.FC<
  Omit<React.ComponentProps<typeof WordQuiz>, 'onNextAction'>
> = props => {
  const [nextAction, setNextAction] = useState<NextActionProps | null>(null);

  return (
    <>
      <WordQuiz {...props} onNextAction={setNextAction} />
      {nextAction && <QuizFooterActionButton {...nextAction} />}
    </>
  );
};

/**
 * Clicks the footer's "Show Answer" button. The button is reported from a
 * passive effect, which may flush after the word is already on screen, so this
 * waits for it to appear.
 */
export const clickShowAnswer = async (user: UserEvent): Promise<void> => {
  await user.click(await screen.findByRole('button', { name: 'Show Answer' }));
};
