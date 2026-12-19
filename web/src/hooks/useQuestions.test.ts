import { renderHook, waitFor, act } from '@testing-library/react';
import type { MockInstance } from 'vitest';

import { apiService } from '../lib/api';
import { Question } from '../types/api';
import { SearchCondition, SearchOperation } from '../types/base';

import { useQuestions } from './useQuestions';

const buildQuestion = (overrides: Partial<Question> = {}): Question => ({
  id: 1,
  question: 'What is 2 + 2?',
  answer: 'A',
  option_a: '4',
  option_b: '3',
  option_c: '5',
  option_d: '6',
  count_failure_practise: 0,
  count_practise: 0,
  notes: '',
  reference: '',
  reminder: null,
  ...overrides,
});

describe('useQuestions', () => {
  let consoleErrorSpy: MockInstance;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    vi.restoreAllMocks();
  });

  it('fetches with the given sort option', async () => {
    vi.spyOn(apiService, 'searchQuestions').mockResolvedValue([]);
    vi.spyOn(apiService, 'getQuestionsCount').mockResolvedValue({ count: 0 });

    renderHook(() => useQuestions({ sort: 'question_asc' }));

    await waitFor(() =>
      expect(apiService.searchQuestions).toHaveBeenCalledWith(
        expect.objectContaining({ sort: 'question_asc' }),
      ),
    );
  });

  it.each([
    { name: 'a single word', term: 'France', pattern: '%France%' },
    {
      name: 'a trimmed phrase as one keyword',
      term: '  take off ',
      pattern: '%take off%',
    },
    {
      name: 'wildcards matched literally',
      term: '50%_',
      pattern: '%50\\%\\_%',
    },
    { name: 'a blank term without a filter', term: '   ', pattern: null },
  ])(
    'searches the list and count on the server with $name',
    async ({ term, pattern }) => {
      const listSpy = vi
        .spyOn(apiService, 'searchQuestions')
        .mockResolvedValue([]);
      const countSpy = vi
        .spyOn(apiService, 'getQuestionsCount')
        .mockResolvedValue({ count: 0 });
      const expectedFilter =
        pattern === null
          ? undefined
          : {
              conditions: [
                'question',
                'option_a',
                'option_b',
                'option_c',
                'option_d',
                'notes',
                'reference',
              ].map(key => ({ key, operator: 'like', value: pattern })),
              logic: 'OR',
            };

      const { result } = renderHook(() =>
        useQuestions({ initialSearchTerm: term }),
      );
      await waitFor(() => expect(result.current.loading).toBe(false));

      expect(listSpy.mock.lastCall?.[0]?.searchFilter).toEqual(expectedFilter);
      expect(countSpy).toHaveBeenLastCalledWith(expectedFilter);
    },
  );

  const extraConditions: SearchCondition[] = [
    { key: 'reminder', operator: SearchOperation.IS_NOT_NULL },
  ];

  it.each([
    {
      name: 'only the extra conditions without a keyword',
      term: '',
      conditions: extraConditions,
    },
    {
      name: 'the extra conditions and a keyword on the question text only',
      term: ' 50% ',
      conditions: [
        { key: 'question', operator: 'like', value: '%50\\%%' },
        ...extraConditions,
      ],
    },
  ])('ANDs $name', async ({ term, conditions }) => {
    const listSpy = vi
      .spyOn(apiService, 'searchQuestions')
      .mockResolvedValue([]);
    const countSpy = vi
      .spyOn(apiService, 'getQuestionsCount')
      .mockResolvedValue({ count: 0 });
    const expectedFilter = { conditions, logic: 'AND' };

    const { result } = renderHook(() =>
      useQuestions({ initialSearchTerm: term, extraConditions }),
    );
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(listSpy.mock.lastCall?.[0]?.searchFilter).toEqual(expectedFilter);
    expect(countSpy).toHaveBeenLastCalledWith(expectedFilter);
  });

  it('searches only the question text when the scope is question', async () => {
    const listSpy = vi
      .spyOn(apiService, 'searchQuestions')
      .mockResolvedValue([]);
    vi.spyOn(apiService, 'getQuestionsCount').mockResolvedValue({ count: 0 });

    const { result } = renderHook(() =>
      useQuestions({ initialSearchTerm: 'take', searchScope: 'question' }),
    );
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(listSpy.mock.lastCall?.[0]?.searchFilter).toEqual({
      conditions: [{ key: 'question', operator: 'like', value: '%take%' }],
      logic: 'AND',
    });
  });

  it.each([
    {
      name: 'a keyword is searched',
      term: 'take',
      extra: undefined,
      rank: 'relevance',
    },
    {
      name: 'a keyword is searched with extra conditions',
      term: 'take',
      extra: extraConditions,
      rank: 'relevance',
    },
    {
      name: 'there is no keyword',
      term: '',
      extra: extraConditions,
      rank: undefined,
    },
    {
      name: 'there is nothing to search',
      term: '',
      extra: undefined,
      rank: undefined,
    },
  ])('requests rank $rank when $name', async ({ term, extra, rank }) => {
    const listSpy = vi
      .spyOn(apiService, 'searchQuestions')
      .mockResolvedValue([]);
    vi.spyOn(apiService, 'getQuestionsCount').mockResolvedValue({ count: 0 });

    const { result } = renderHook(() =>
      useQuestions({ initialSearchTerm: term, extraConditions: extra }),
    );
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(listSpy.mock.lastCall?.[0]?.rank).toBe(rank);
  });

  it('keeps the server results without filtering them again', async () => {
    const question = buildQuestion({ question: 'Unrelated text' });
    vi.spyOn(apiService, 'searchQuestions').mockResolvedValue([question]);
    vi.spyOn(apiService, 'getQuestionsCount').mockResolvedValue({ count: 1 });

    const { result } = renderHook(() => useQuestions());
    await waitFor(() => expect(result.current.loading).toBe(false));

    act(() => {
      result.current.setSearchTerm('paris');
    });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.questions).toEqual([question]);
  });

  it('mirrors entities/fetchEntities as questions/fetchQuestions', async () => {
    const question = buildQuestion();
    vi.spyOn(apiService, 'searchQuestions').mockResolvedValue([question]);
    vi.spyOn(apiService, 'getQuestionsCount').mockResolvedValue({ count: 1 });

    const { result } = renderHook(() => useQuestions());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.questions).toEqual([question]);
    expect(result.current.entities).toEqual([question]);
    expect(result.current.fetchQuestions).toBe(result.current.fetchEntities);
  });
});
