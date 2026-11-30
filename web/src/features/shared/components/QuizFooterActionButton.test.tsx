import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { QuizFooterActionButton } from './QuizFooterActionButton';

describe('QuizFooterActionButton', () => {
  it.each([
    { name: 'idle', props: {}, isDisabled: false, hasSpinner: false },
    {
      name: 'disabled',
      props: { disabled: true },
      isDisabled: true,
      hasSpinner: false,
    },
    {
      name: 'loading',
      props: { loading: true },
      isDisabled: true,
      hasSpinner: true,
    },
  ])('handles the $name state', async ({ props, isDisabled, hasSpinner }) => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<QuizFooterActionButton onClick={onClick} label='Act' {...props} />);

    const button = screen.getByRole('button', { name: 'Act' });
    await user.click(button);

    expect(button.hasAttribute('disabled')).toBe(isDisabled);
    expect(onClick).toHaveBeenCalledTimes(isDisabled ? 0 : 1);
    expect(screen.queryByTestId('footer-action-spinner') !== null).toBe(
      hasSpinner,
    );
  });
});
