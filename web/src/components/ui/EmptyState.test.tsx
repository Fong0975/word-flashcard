import { render, screen } from '@testing-library/react';

import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('renders default title, description, and icon', () => {
    render(<EmptyState onRefresh={vi.fn()} />);

    expect(screen.getByText('No data found')).toBeInTheDocument();
    expect(
      screen.getByText(/no items in your collection/i),
    ).toBeInTheDocument();
    expect(screen.getByTestId('status-icon-empty')).toBeInTheDocument();
  });

  it('renders custom title, description, and icon when provided', () => {
    render(
      <EmptyState
        onRefresh={vi.fn()}
        icon='search'
        title='No results'
        description='Try a different search term.'
      />,
    );

    expect(screen.getByText('No results')).toBeInTheDocument();
    expect(
      screen.getByText('Try a different search term.'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('status-icon-search')).toBeInTheDocument();
  });
});
