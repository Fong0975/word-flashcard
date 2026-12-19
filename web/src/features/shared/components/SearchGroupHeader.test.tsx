import { render, screen } from '@testing-library/react';

import { SearchGroupHeader } from './SearchGroupHeader';

describe('SearchGroupHeader', () => {
  it('renders the label as a heading', () => {
    render(<SearchGroupHeader label='Exact match' />);
    expect(
      screen.getByRole('heading', { name: 'Exact match', level: 3 }),
    ).toBeInTheDocument();
  });
});
