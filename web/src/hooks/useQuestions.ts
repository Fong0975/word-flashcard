import { useMemo } from 'react';

import { apiService } from '../lib/api';
import { Question } from '../types/api';
import {
  SearchCondition,
  SearchFilter,
  SearchOperation,
  SearchLogic,
} from '../types/base';
import { EntityListHook } from '../types';
import { escapeLikePattern } from '../utils/searchFilters';

import { useLatestRef } from './ui/useLatestRef';
import { useEntityList, UseEntityListOptions } from './useEntityList';

// Keep the original interface for backward compatibility
export interface UseQuestionsState {
  questions: Question[];
}

export interface UseQuestionsActions {
  fetchQuestions: (page?: number) => Promise<string | undefined>;
}

export type QuestionSearchScope = 'all' | 'question';

export interface UseQuestionsOptions {
  itemsPerPage?: number;
  initialPage?: number;
  initialSearchTerm?: string;
  autoFetch?: boolean;
  /**
   * Additional filter conditions to AND with keyword search results. Pass a
   * stable reference, as a new one rebuilds the search.
   */
  extraConditions?: readonly SearchCondition[];
  sort?: string;
  /**
   * Which fields the keyword is matched against: `all` also searches options,
   * notes and reference, `question` only the question text.
   */
  searchScope?: QuestionSearchScope;
}

export interface UseQuestionsReturn
  extends UseQuestionsState, UseQuestionsActions, EntityListHook<Question> {}

const SEARCHABLE_QUESTION_KEYS = [
  'question',
  'option_a',
  'option_b',
  'option_c',
  'option_d',
  'notes',
  'reference',
] as const;

const isKeywordCondition = (condition: SearchCondition): boolean =>
  condition.key === 'question' && condition.operator === SearchOperation.LIKE;

/**
 * Builds a filter matching questions whose text, any answer option, notes or
 * reference contains the whole search term, narrowed by any extra conditions.
 *
 * A filter has a single logic operator, so it cannot OR the keyword across
 * fields and also AND the extra conditions. With extra conditions, or when the
 * user asks for it, the keyword is therefore matched against the question text
 * only.
 *
 * @param searchTerm - Raw search input; surrounding whitespace is ignored.
 * @param extraConditions - Conditions every result must also satisfy.
 * @param searchScope - `question` limits the keyword to the question text.
 * @returns The filter, or `undefined` when there is nothing to filter by.
 */
const createQuestionsSearchFilter = (
  searchTerm: string,
  extraConditions: readonly SearchCondition[] = [],
  searchScope: QuestionSearchScope = 'all',
): SearchFilter | undefined => {
  const hasExtra = extraConditions.length > 0;
  const keyword = searchTerm.trim();
  const questionOnly = hasExtra || searchScope === 'question';
  const keywordKeys = questionOnly
    ? (['question'] as const)
    : SEARCHABLE_QUESTION_KEYS;
  const value = `%${escapeLikePattern(keyword)}%`;
  const keywordConditions: SearchCondition[] = keyword
    ? keywordKeys.map(key => ({ key, operator: SearchOperation.LIKE, value }))
    : [];

  const conditions = [...keywordConditions, ...extraConditions];
  if (conditions.length === 0) {
    return undefined;
  }

  return {
    conditions,
    logic: questionOnly ? SearchLogic.AND : SearchLogic.OR,
  };
};

export const useQuestions = (
  options: UseQuestionsOptions = {},
): UseQuestionsReturn => {
  const {
    itemsPerPage = 20,
    initialPage = 1,
    initialSearchTerm = '',
    autoFetch = true,
    extraConditions,
    sort,
    searchScope = 'all',
  } = options;

  // Use a ref so the fetchList closure always reads the latest sort value
  // without needing to be recreated when sort changes.
  const sortRef = useLatestRef(sort);

  // Create configuration for the generic hook
  const entityListOptions = useMemo(
    (): UseEntityListOptions<Question> => ({
      entityName: 'questions',
      apiService: {
        fetchList: params =>
          apiService.searchQuestions({
            ...params,
            sort: sortRef.current,
            // Only a keyword search has a relevance to rank by.
            rank: params.searchFilter?.conditions.some(isKeywordCondition)
              ? 'relevance'
              : undefined,
          }),
        getCount: searchFilter => apiService.getQuestionsCount(searchFilter),
      },
      searchConfig: {
        type: 'server',
        createSearchFilter: searchTerm =>
          createQuestionsSearchFilter(searchTerm, extraConditions, searchScope),
      },
      itemsPerPage,
      initialPage,
      initialSearchTerm,
      autoFetch,
    }),
    [
      itemsPerPage,
      initialPage,
      initialSearchTerm,
      autoFetch,
      extraConditions,
      searchScope,
      sortRef,
    ],
  );

  // Use the generic hook
  const entityListResult = useEntityList<Question>(entityListOptions);

  // Map the generic result to the specific Question interface
  return useMemo(
    (): UseQuestionsReturn => ({
      // State mapping: entities -> questions (keep both for compatibility)
      entities: entityListResult.entities, // Standard EntityListHook interface
      questions: entityListResult.entities, // Backward compatibility
      loading: entityListResult.loading,
      error: entityListResult.error,
      currentPage: entityListResult.currentPage,
      totalPages: entityListResult.totalPages,
      hasNext: entityListResult.hasNext,
      hasPrevious: entityListResult.hasPrevious,
      itemsPerPage: entityListResult.itemsPerPage,
      searchTerm: entityListResult.searchTerm,
      totalCount: entityListResult.totalCount,

      // Actions mapping: fetchEntities -> fetchQuestions (keep both for compatibility)
      fetchEntities: entityListResult.fetchEntities, // Standard EntityListHook interface
      fetchQuestions: entityListResult.fetchEntities, // Backward compatibility
      nextPage: entityListResult.nextPage,
      previousPage: entityListResult.previousPage,
      goToPage: entityListResult.goToPage,
      goToFirst: entityListResult.goToFirst,
      goToLast: entityListResult.goToLast,
      refresh: entityListResult.refresh,
      clearError: entityListResult.clearError,
      setSearchTerm: entityListResult.setSearchTerm,
    }),
    [entityListResult],
  );
};
