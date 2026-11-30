import React from 'react';

import {
  QuizFooterActionButton,
  NextActionProps,
} from '../../../shared/components/QuizFooterActionButton';

import {
  FamiliarityRatingButtons,
  FamiliarityRatingButtonsProps,
} from './FamiliarityRatingButtons';

/** The controls the word quiz pins to the page footer for its current stage. */
export type WordQuizFooterContent =
  | { type: 'showAnswer'; action: NextActionProps }
  | { type: 'rating'; rating: FamiliarityRatingButtonsProps };

/** Renders the footer controls reported by the word quiz. */
export const WordQuizFooter: React.FC<{ content: WordQuizFooterContent }> = ({
  content,
}) =>
  content.type === 'showAnswer' ? (
    <QuizFooterActionButton {...content.action} />
  ) : (
    <FamiliarityRatingButtons {...content.rating} />
  );
