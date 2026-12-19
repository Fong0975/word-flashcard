import { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Mock } from 'vitest';

import { Word } from '../../types/api';
import { FamiliarityLevel } from '../../types/base';
import { useWords, type UseWordsReturn } from '../../hooks/useWords';
import { TestMemoryRouter } from '../../test-utils/TestMemoryRouter';

import { WordsReviewTab } from './WordsReviewTab';

vi.mock('../../hooks/useWords');

// Companion to WordsReviewTab.test.tsx, split out to stay under the
// project's max-lines limit. Covers the keyword search presentation: result
// group headers, the sort hint and the search scope.
vi.mock('../shared/components/EntityReviewTab', () => ({
  EntityReviewTab: (props: {
    toolbarContent?: ReactNode;
    searchInlineContent?: ReactNode;
    entityListHook: { entities: Word[] };
    renderCard: (entity: Word, index: number) => ReactNode;
    renderGroupHeader?: (entity: Word, previous: Word | undefined) => ReactNode;
  }) => (
    <div>
      {props.toolbarContent}
      {props.searchInlineContent}
      {props.entityListHook.entities.map((entity, index, all) => (
        <div key={entity.id}>
          {props.renderGroupHeader?.(entity, all[index - 1])}
          {props.renderCard(entity, index)}
        </div>
      ))}
    </div>
  ),
}));

vi.mock('./WordCard', () => ({
  WordCard: (props: { word: Word; searchTerm?: string }) => (
    <span>
      Card {props.word.word} [{props.searchTerm}]
    </span>
  ),
}));

vi.mock('./word-form', () => ({
  WordFormModal: () => null,
}));

vi.mock('./WordStatsModal', () => ({
  WordStatsModal: () => null,
}));

const buildWord = (id: number, word: string, definition = ''): Word => ({
  id,
  word,
  familiarity: FamiliarityLevel.RED,
  reminder: null,
  count_practise: 0,
  definitions: [
    {
      id,
      definition,
      examples: [],
      notes: '',
      part_of_speech: 'adj',
      phonetics: {},
    },
  ],
});

const buildWordsHook = (
  overrides: Partial<UseWordsReturn> = {},
): UseWordsReturn => ({
  words: [],
  entities: [],
  loading: false,
  error: null,
  currentPage: 1,
  totalPages: 1,
  hasNext: false,
  hasPrevious: false,
  itemsPerPage: 30,
  searchTerm: '',
  totalCount: 0,
  fetchWords: vi.fn().mockResolvedValue(undefined),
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

const renderTab = (hookOverrides: Partial<UseWordsReturn> = {}) => {
  const hook = buildWordsHook(hookOverrides);
  (useWords as Mock).mockReturnValue(hook);

  render(
    <TestMemoryRouter initialEntries={['/']}>
      <WordsReviewTab />
    </TestMemoryRouter>,
  );

  return hook;
};

const lastUseWordsOptions = () => {
  const calls = (useWords as Mock).mock.calls;
  return calls[calls.length - 1][0];
};

describe('WordsReviewTab keyword search', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('shows a header for each group of results with the committed term passed to the cards', () => {
    renderTab({
      searchTerm: ' pleasant ',
      entities: [
        buildWord(1, 'pleasant'),
        buildWord(2, 'unpleasant'),
        buildWord(3, 'displeasant'),
        buildWord(4, 'abide', 'a pleasant stay'),
      ],
    });

    expect(
      screen.getAllByRole('heading').map(heading => heading.textContent),
    ).toEqual([
      'Exact match',
      'Word matches',
      'Found in definitions and notes',
    ]);
    expect(screen.getByText('Card pleasant [pleasant]')).toBeInTheDocument();
  });

  it('shows no group header and no sort tooltip without a search term', () => {
    renderTab({ entities: [buildWord(1, 'pleasant')] });

    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Sort: Default' }),
    ).not.toHaveAttribute('title');
  });

  it('explains the sort order in the sort button tooltip while searching', () => {
    renderTab({ searchTerm: 'pleasant', entities: [buildWord(1, 'pleasant')] });

    expect(
      screen.getByRole('button', { name: 'Sort: Default' }),
    ).toHaveAttribute('title', 'Best matches first, then sorted within groups');
  });

  it('searches all fields by default and switches to the word only scope', async () => {
    const user = userEvent.setup();
    renderTab();

    expect(lastUseWordsOptions().searchScope).toBe('all');

    await user.click(
      screen.getByRole('button', { name: 'Search scope: All fields' }),
    );

    expect(lastUseWordsOptions().searchScope).toBe('word');
    expect(sessionStorage.getItem('word-review-search-scope')).toBe('word');
  });

  it('restores the stored search scope', () => {
    sessionStorage.setItem('word-review-search-scope', 'word');
    renderTab();

    expect(lastUseWordsOptions().searchScope).toBe('word');
    expect(
      screen.getByRole('button', { name: 'Search scope: Word only' }),
    ).toBeInTheDocument();
  });
});
