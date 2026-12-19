import { render, screen } from '@testing-library/react';

import { EntityListHook, BaseEntity, EntityReviewConfig } from '../../../types';

import { EntityReviewTab } from './EntityReviewTab';

// Companion to EntityReviewTab.test.tsx, split out to stay under the
// project's max-lines limit. Covers the content slots EntityReviewTab
// renders around the list: quick filters, additional content, the inline
// search content and the group header.
interface TestEntity extends BaseEntity {
  name: string;
}

const buildEntityListHook = (
  overrides: Partial<EntityListHook<TestEntity>> = {},
): EntityListHook<TestEntity> => ({
  entities: [],
  loading: false,
  error: null,
  currentPage: 1,
  totalPages: 1,
  hasNext: false,
  hasPrevious: false,
  itemsPerPage: 10,
  searchTerm: '',
  totalCount: 0,
  fetchEntities: vi.fn().mockResolvedValue(undefined),
  nextPage: vi.fn().mockResolvedValue(undefined),
  previousPage: vi.fn().mockResolvedValue(undefined),
  goToPage: vi.fn().mockResolvedValue(undefined),
  goToFirst: vi.fn().mockResolvedValue(undefined),
  goToLast: vi.fn().mockResolvedValue(undefined),
  refresh: vi.fn().mockResolvedValue(undefined),
  clearError: vi.fn(),
  setSearchTerm: vi.fn(),
  ...overrides,
});

const config: EntityReviewConfig = {
  title: 'Words',
  entityName: 'word',
  entityNamePlural: 'words',
  enableSearch: true,
};

describe('EntityReviewTab content slots', () => {
  it('renders the inline search content inside the search bar', () => {
    render(
      <EntityReviewTab
        config={config}
        actions={{}}
        entityListHook={buildEntityListHook()}
        renderCard={entity => <span>{entity.name}</span>}
        searchInlineContent={<button type='button'>Scope</button>}
      />,
    );

    expect(screen.getByRole('button', { name: 'Scope' })).toBeInTheDocument();
  });

  it('passes the group header renderer on to the list', () => {
    render(
      <EntityReviewTab
        config={config}
        actions={{}}
        entityListHook={buildEntityListHook({
          entities: [{ id: 1, name: 'apple' }],
          totalCount: 1,
        })}
        renderCard={entity => <span>{entity.name}</span>}
        renderGroupHeader={() => <h3>Best matches</h3>}
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'Best matches' }),
    ).toBeInTheDocument();
  });

  it('renders quick filters and additional content', () => {
    render(
      <EntityReviewTab
        config={config}
        actions={{}}
        entityListHook={buildEntityListHook()}
        renderCard={entity => <span>{entity.name}</span>}
        quickFiltersContent={<div>Quick filters</div>}
        additionalContent={<div>Additional content</div>}
      />,
    );

    expect(screen.getByText('Quick filters')).toBeInTheDocument();
    expect(screen.getByText('Additional content')).toBeInTheDocument();
  });
});
