import { render, screen } from '@testing-library/react';

import { EntityEmptyState } from './EntityEmptyState';

describe('EntityEmptyState', () => {
  it.each([
    {
      name: 'no data',
      props: { searchTerm: '' },
      icon: 'add',
      title: 'No words yet',
      description: 'Click "Add" to create your first word card.',
    },
    {
      name: 'search without results',
      props: { searchTerm: 'xyz' },
      icon: 'search',
      title: 'No words found',
      description: 'No words match "xyz".',
    },
    {
      name: 'quick filters without results',
      props: { searchTerm: '', hasActiveFilters: true },
      icon: 'search',
      title: 'No words found',
      description: 'No words match the selected filters.',
    },
    {
      name: 'search taking precedence over quick filters',
      props: { searchTerm: 'xyz', hasActiveFilters: true },
      icon: 'search',
      title: 'No words found',
      description: 'No words match "xyz".',
    },
  ])('renders the $name state', ({ props, icon, title, description }) => {
    render(
      <EntityEmptyState
        entityName='Word'
        entityNamePlural='Words'
        {...props}
      />,
    );

    expect(screen.getByTestId(`status-icon-${icon}`)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    expect(screen.getByText(description)).toBeInTheDocument();
  });
});
