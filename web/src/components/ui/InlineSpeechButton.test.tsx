import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Mock } from 'vitest';

import { speakText, warmUpSpeech } from '../../features/shared/speech';

import { InlineSpeechButton } from './InlineSpeechButton';

vi.mock('../../features/shared/speech');

const mockedSpeakText = speakText as Mock;

describe('InlineSpeechButton', () => {
  beforeEach(() => {
    mockedSpeakText.mockReset();
    mockedSpeakText.mockReturnValue(true);
    (warmUpSpeech as Mock).mockReset();
  });

  it.each([
    { accent: 'uk', label: 'UK', locale: 'en-GB' },
    { accent: 'us', label: 'US', locale: 'en-US' },
  ] as const)(
    'speaks with $locale and tracks the playing state',
    async ({ accent, label, locale }) => {
      const user = userEvent.setup();
      render(<InlineSpeechButton text='apple' accent={accent} />);
      const button = screen.getByRole('button', {
        name: `Play ${label} pronunciation of apple`,
      });

      await user.click(button);

      expect(warmUpSpeech).toHaveBeenCalled();
      expect(mockedSpeakText).toHaveBeenCalledWith(
        'apple',
        locale,
        expect.any(Function),
      );
      expect(button).toHaveAttribute('aria-busy', 'true');

      act(() => mockedSpeakText.mock.calls[0][2]());

      expect(button).toHaveAttribute('aria-busy', 'false');
    },
  );

  it('does not submit a surrounding form', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <form onSubmit={onSubmit}>
        <InlineSpeechButton text='apple' accent='us' />
      </form>,
    );

    await user.click(screen.getByRole('button'));

    expect(onSubmit).not.toHaveBeenCalled();
  });
});
