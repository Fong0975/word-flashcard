import { useEffect, useRef } from 'react';

import { FamiliarityLevel } from '../../../../types/base';
import type { WordQuizFooterContent } from '../components/WordQuizFooter';

interface UseWordQuizFooterOptions {
  /** Must be referentially stable. */
  onFooterChange?: (content: WordQuizFooterContent | null) => void;
  isWordOnScreen: boolean;
  showAnswer: boolean;
  isProcessing: boolean;
  processingLevel: FamiliarityLevel | null;
  onShowAnswer: () => void;
  onRate: (level: FamiliarityLevel) => void;
}

/**
 * Reports the footer controls for the word quiz's current stage: "Show Answer"
 * on the question stage, the familiarity ratings on the answer stage, and
 * `null` while no word is on screen and after unmounting.
 */
export const useWordQuizFooter = ({
  onFooterChange,
  isWordOnScreen,
  showAnswer,
  isProcessing,
  processingLevel,
  onShowAnswer,
  onRate,
}: UseWordQuizFooterOptions): void => {
  // The handlers are recreated on every render. Reporting them directly would
  // update the page's state on every render and loop, so the reported controls
  // call them through a ref instead.
  const handlersRef = useRef({ onShowAnswer, onRate });
  useEffect(() => {
    handlersRef.current = { onShowAnswer, onRate };
  });

  useEffect(() => {
    if (!isWordOnScreen) {
      onFooterChange?.(null);
      return;
    }
    onFooterChange?.(
      showAnswer
        ? {
            type: 'rating',
            rating: {
              onSelect: level => handlersRef.current.onRate(level),
              disabled: isProcessing,
              loadingLevel: processingLevel,
            },
          }
        : {
            type: 'showAnswer',
            action: {
              onClick: () => handlersRef.current.onShowAnswer(),
              label: 'Show Answer',
              disabled: isProcessing,
              className:
                'glass-button-primary w-full rounded-lg px-8 py-3 font-medium md:text-lg',
            },
          },
    );
  }, [
    onFooterChange,
    isWordOnScreen,
    showAnswer,
    isProcessing,
    processingLevel,
  ]);

  useEffect(() => () => onFooterChange?.(null), [onFooterChange]);
};
