import { render, screen } from '@testing-library/react';

import { FamiliarityLevel } from '../../../../types/base';
import { FAMILIARITY_LABELS } from '../../../shared/constants/familiarity';

import { WordQuizFooter, WordQuizFooterContent } from './WordQuizFooter';

describe('WordQuizFooter', () => {
  const cases: {
    content: WordQuizFooterContent;
    buttons: string[];
  }[] = [
    {
      content: {
        type: 'showAnswer',
        action: { onClick: vi.fn(), label: 'Show Answer' },
      },
      buttons: ['Show Answer'],
    },
    {
      content: { type: 'rating', rating: { onSelect: vi.fn() } },
      buttons: [
        FAMILIARITY_LABELS[FamiliarityLevel.RED],
        FAMILIARITY_LABELS[FamiliarityLevel.YELLOW],
        FAMILIARITY_LABELS[FamiliarityLevel.GREEN],
      ],
    },
  ];

  it.each(cases)(
    'renders the $content.type controls',
    ({ content, buttons }) => {
      render(<WordQuizFooter content={content} />);

      expect(
        screen.getAllByRole('button').map(button => button.textContent),
      ).toEqual(buttons);
    },
  );
});
