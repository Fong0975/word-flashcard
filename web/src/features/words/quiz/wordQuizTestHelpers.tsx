import React, { useState } from 'react';
import { screen } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

import { WordQuiz } from './WordQuiz';
import {
  WordQuizFooter,
  WordQuizFooterContent,
} from './components/WordQuizFooter';

/**
 * Renders `WordQuiz` together with the footer controls it reports, standing in
 * for the footer `WordQuizPage` provides.
 */
export const WordQuizWithFooter: React.FC<
  Omit<React.ComponentProps<typeof WordQuiz>, 'onFooterChange'>
> = props => {
  const [footerContent, setFooterContent] =
    useState<WordQuizFooterContent | null>(null);

  return (
    <>
      <WordQuiz {...props} onFooterChange={setFooterContent} />
      {footerContent && <WordQuizFooter content={footerContent} />}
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
