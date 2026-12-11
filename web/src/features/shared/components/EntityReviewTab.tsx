import { ReactNode } from 'react';

import { LoadingSpinner } from '../../../components/ui/LoadingSpinner';
import { ErrorMessage } from '../../../components/ui/ErrorMessage';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ToastContainer } from '../../../components/ui';
import {
  EntityListHook,
  BaseEntity,
  EntityReviewConfig,
  EntityReviewActions,
  BaseComponentProps,
} from '../../../types';
import { useDebouncedSearchInput } from '../hooks/useDebouncedSearchInput';
import { useRefreshAction } from '../hooks/useRefreshAction';
import { useHasLoadedOnce } from '../hooks/useHasLoadedOnce';

import { ReviewTabActionButtons } from './ReviewTabActionButtons';
import { EntityReviewSearchBar } from './EntityReviewSearchBar';
import { EntityListSection } from './EntityListSection';

interface EntityReviewTabProps<
  T extends BaseEntity,
> extends BaseComponentProps {
  readonly config: EntityReviewConfig;
  readonly actions: EntityReviewActions;
  readonly entityListHook: EntityListHook<T>;
  readonly renderCard: (entity: T, index: number) => ReactNode;
  readonly additionalContent?: ReactNode;
  readonly quickFiltersContent?: ReactNode;
  readonly toolbarContent?: ReactNode;
  readonly onTotalCountClick?: () => void;
  /**
   * Enables a '+' button in the search bar. `canAdd` decides, for the
   * committed (trimmed) search term, whether the entity is still missing.
   */
  readonly addFromSearch?: {
    readonly canAdd: (term: string) => boolean;
    readonly onAdd: (term: string) => void;
    readonly label?: string;
  };
}

/**
 * Generic EntityReviewTab component
 *
 * Provides a standardized layout and functionality for entity review pages.
 * Supports pagination, search, loading states, and quiz integration.
 *
 * @example
 * ```tsx
 * <EntityReviewTab
 *   config={{
 *     title: "Word Review",
 *     entityName: "word",
 *     entityNamePlural: "words",
 *     enableSearch: true,
 *     enableQuiz: true,
 *     searchPlaceholder: "Search words..."
 *   }}
 *   actions={{
 *     onNew: handleNew,
 *     onQuizSetup: handleQuizSetup,
 *     onSearch: setSearchTerm
 *   }}
 *   entityListHook={wordsHook}
 *   renderCard={(word, index) => (
 *     <WordCard key={word.id} word={word} index={index} />
 *   )}
 *   additionalContent={<>Modals here</>}
 * />
 * ```
 */
export const EntityReviewTab = <T extends BaseEntity>({
  config,
  actions,
  entityListHook,
  renderCard,
  additionalContent,
  quickFiltersContent,
  toolbarContent,
  onTotalCountClick,
  addFromSearch,
  className = '',
}: EntityReviewTabProps<T>) => {
  const {
    entities,
    loading,
    error,
    currentPage,
    totalPages,
    hasNext,
    hasPrevious,
    itemsPerPage,
    searchTerm,
    totalCount,
    nextPage,
    previousPage,
    goToPage,
    goToFirst,
    goToLast,
    refresh,
    clearError,
    setSearchTerm,
  } = entityListHook;

  const defaultEmptyState = {
    icon: 'empty' as const,
    title: `No ${config.entityNamePlural.toLowerCase()} found`,
    description: `Get started by adding your first ${config.entityName.toLowerCase()}.`,
  };

  const emptyStateConfig = config.emptyStateConfig || defaultEmptyState;

  const {
    inputValue,
    handleChange,
    handleCompositionStart,
    handleCompositionEnd,
    clearSearch,
  } = useDebouncedSearchInput({
    searchTerm,
    onCommit: term => {
      setSearchTerm(term);
      if (actions.onSearch) {
        actions.onSearch(term);
      }
    },
  });

  const { isRefreshing, handleRefresh, toasts, removeToast } = useRefreshAction(
    actions.onRefresh,
  );

  // Only offer "add" once the list reflects exactly what is typed in the box.
  const committedTerm = searchTerm.trim();
  const showAddFromSearch = Boolean(
    addFromSearch &&
    committedTerm &&
    !loading &&
    inputValue.trim() === committedTerm &&
    addFromSearch.canAdd(committedTerm),
  );

  const hasLoadedOnce = useHasLoadedOnce(loading);

  // Only the first load replaces the whole tree: doing so on a later refetch
  // would unmount the search input and drop its focus.
  if (loading && entities.length === 0 && !searchTerm && !hasLoadedOnce) {
    return (
      <div className={`space-y-6 ${className}`}>
        <div>
          <h2 className='text-2xl font-semibold text-gray-900 dark:text-white'>
            {config.title}
          </h2>
        </div>
        <LoadingSpinner />
        {additionalContent}
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div>
        <h2 className='text-2xl font-semibold text-gray-900 dark:text-white'>
          {config.title}
        </h2>
        <p className='mt-1 text-gray-600 dark:text-gray-300'>
          Manage and review your {config.entityNamePlural.toLowerCase()}
        </p>

        <ReviewTabActionButtons
          showQuiz={Boolean(
            config.enableQuiz && entities.length > 0 && actions.onQuizSetup,
          )}
          onQuizSetup={actions.onQuizSetup}
          onRefresh={actions.onRefresh ? handleRefresh : undefined}
          isRefreshing={isRefreshing}
          onNew={actions.onNew}
        />
      </div>

      {/* Toolbar (e.g. sort controls) */}
      {toolbarContent}

      {/* Search */}
      {config.enableSearch && (
        <EntityReviewSearchBar
          value={inputValue}
          onChange={handleChange}
          onCompositionStart={handleCompositionStart}
          onCompositionEnd={handleCompositionEnd}
          onClear={clearSearch}
          onAdd={
            showAddFromSearch && addFromSearch
              ? () => addFromSearch.onAdd(committedTerm)
              : undefined
          }
          addLabel={addFromSearch?.label}
          placeholder={
            config.searchPlaceholder ||
            `Search ${config.entityNamePlural.toLowerCase()}...`
          }
          quickFiltersContent={quickFiltersContent}
        />
      )}

      {/* Error State */}
      {error && (
        <ErrorMessage
          error={error}
          onRetry={() => window.location.reload()}
          onDismiss={clearError}
        />
      )}

      {/* Empty State - No entities at all */}
      {!loading && entities.length === 0 && !searchTerm && (
        <EmptyState
          icon={emptyStateConfig.icon}
          title={emptyStateConfig.title}
          description={emptyStateConfig.description}
          onRefresh={refresh}
        />
      )}

      {/* Empty State - No search results */}
      {!loading && entities.length === 0 && searchTerm && (
        <EmptyState
          icon='search'
          title={`No ${config.entityNamePlural.toLowerCase()} found`}
          description={`No ${config.entityNamePlural.toLowerCase()} match "${searchTerm}". Try a different search term.`}
          onRefresh={refresh}
        />
      )}

      {/* Entity List */}
      {entities.length > 0 && (
        <EntityListSection
          entities={entities}
          renderCard={renderCard}
          currentPage={currentPage}
          itemsPerPage={itemsPerPage}
          totalCount={totalCount}
          onTotalCountClick={onTotalCountClick}
          entityNamePlural={config.entityNamePlural}
          loading={loading}
          totalPages={totalPages}
          hasNext={hasNext}
          hasPrevious={hasPrevious}
          onPageChange={goToPage}
          onNext={nextPage}
          onPrevious={previousPage}
          onFirst={goToFirst}
          onLast={goToLast}
        />
      )}

      {/* Additional Content (Modals, etc.) */}
      {additionalContent}

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onRemoveToast={removeToast} />
    </div>
  );
};
