import { render, screen } from '@testing-library/react';

import { QuizResultHeader } from './QuizResultHeader';

describe('QuizResultHeader', () => {
  it.each([
    { tone: 'green' as const, iconClass: 'text-green-700' },
    { tone: 'yellow' as const, iconClass: 'text-yellow-700' },
    { tone: 'red' as const, iconClass: 'text-error' },
  ])('renders the message and a $tone check mark', ({ tone, iconClass }) => {
    render(<QuizResultHeader tone={tone} message='some message' />);

    expect(
      screen.getByRole('heading', { name: 'Quiz Complete' }),
    ).toBeInTheDocument();
    expect(screen.getByText('some message')).toBeInTheDocument();
    expect(screen.getByTestId('status-icon-success')).toBeInTheDocument();
    expect(screen.getByTestId('status-icon')).toHaveClass(iconClass);
  });
});
