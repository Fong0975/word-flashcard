import React, { lazy, Suspense, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { useWords } from '../../hooks/useWords';
import {
  useModalManager,
  MODAL_NAMES,
} from '../../hooks/shared/useModalManager';
import { useToast } from '../../hooks/ui/useToast';
import { EntityReviewTab } from '../shared/components/EntityReviewTab';
import { useQuickFilters } from '../shared/hooks/useQuickFilters';
import { useUrlSyncedEntityList } from '../shared/hooks/useUrlSyncedEntityList';
import { ToastContainer } from '../../components/ui';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { ModalLoadingFallback } from '../../components/ui/ModalLoadingFallback';
import {
  QuizSetupModal,
  QuizSetupConfig,
} from '../shared/components/QuizSetupModal';
import { Word, BaseComponentProps } from '../../types';
import {
  FamiliarityLevel,
  SearchCondition,
  SearchOperation,
} from '../../types/base';
import {
  FAMILIARITY_LABELS,
  getFamiliarityDisplayColors,
} from '../shared/constants/familiarity';
import {
  WITH_REMINDER_CONDITIONS,
  WITH_REMINDER_FILTER,
} from '../shared/constants/reminder';
import {
  QuickFilterBar,
  QuickFilterOption,
} from '../shared/components/QuickFilterBar';
import { SortMenu } from '../shared/components/SortMenu';
import { SearchGroupHeader } from '../shared/components/SearchGroupHeader';
import { SearchScopeToggle } from '../shared/components/SearchScopeToggle';
import { useSearchScope } from '../shared/hooks/useSearchScope';

import { WordFormModal } from './word-form';
import { WordCard } from './WordCard';
import { WORD_MATCH_GROUP_LABELS, getWordMatchGroup } from './wordSearchMatch';
import {
  hasExactWordMatch,
  useAddWordFromSearch,
} from './useAddWordFromSearch';

// Pulls in `recharts`, so it's only downloaded once the stats modal is
// actually opened rather than as part of the main bundle.
const WordStatsModal = lazy(() =>
  import('./WordStatsModal').then(m => ({ default: m.WordStatsModal })),
);

type WordsReviewTabProps = BaseComponentProps;

const SESSION_SEARCH_KEY = 'word-review-search';
const SESSION_QUICK_FILTERS_KEY = 'word-review-quick-filters';
const SESSION_SEARCH_SCOPE_KEY = 'word-review-search-scope';

const SORT_WITHIN_MATCHES_HINT =
  'Best matches first, then sorted within groups';

const SORT_OPTIONS = [
  { label: 'Default', value: '' },
  { label: 'Alphabetical (reversed)', value: '-word' },
  { label: 'Practice count', value: 'count_practise,word' },
  { label: 'Practice count (reversed)', value: '-count_practise,word' },
] as const;

const WORD_QUICK_FILTERS: readonly QuickFilterOption[] = [
  {
    key: 'familiarity:red',
    label: FAMILIARITY_LABELS[FamiliarityLevel.RED],
    dotClassName: getFamiliarityDisplayColors(FamiliarityLevel.RED).dot,
  },
  {
    key: 'familiarity:yellow',
    label: FAMILIARITY_LABELS[FamiliarityLevel.YELLOW],
    dotClassName: getFamiliarityDisplayColors(FamiliarityLevel.YELLOW).dot,
  },
  {
    key: 'familiarity:green',
    label: FAMILIARITY_LABELS[FamiliarityLevel.GREEN],
    dotClassName: getFamiliarityDisplayColors(FamiliarityLevel.GREEN).dot,
  },
  WITH_REMINDER_FILTER,
];

export const WordsReviewTab: React.FC<WordsReviewTabProps> = ({
  className = '',
}) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const modalManager = useModalManager();
  const { toasts, showError, showWarning, removeToast } = useToast();
  const [isStatsOpen, setIsStatsOpen] = useState(false);

  const { activeFilters, toggleFilter, filtersKey } = useQuickFilters(
    SESSION_QUICK_FILTERS_KEY,
  );

  const { scope: searchScope, setScope: setSearchScope } =
    useSearchScope<'word'>(SESSION_SEARCH_SCOPE_KEY, 'word');

  // Read the persisted search term from sessionStorage once on mount (clears when browser closes).
  const [initialSessionTerm] = useState(
    () => sessionStorage.getItem(SESSION_SEARCH_KEY) ?? '',
  );

  const urlPage = useMemo(() => {
    const p = parseInt(searchParams.get('page') || '1', 10);
    return isNaN(p) || p < 1 ? 1 : p;
  }, [searchParams]);

  const initialUrlSort = useMemo(
    () => searchParams.get('sort') || '',
    [searchParams],
  );

  // Build extra filter conditions based on active quick filters
  const extraConditions = useMemo((): SearchCondition[] => {
    const conditions: SearchCondition[] = [];

    // Combine all selected familiarity values into a single IN condition
    const selectedFamiliarities = activeFilters
      .filter(k => k.startsWith('familiarity:'))
      .map(k => k.slice('familiarity:'.length));
    if (selectedFamiliarities.length > 0) {
      conditions.push({
        key: 'familiarity',
        operator: SearchOperation.IN,
        value: JSON.stringify(selectedFamiliarities),
      });
    }

    if (activeFilters.includes(WITH_REMINDER_FILTER.key)) {
      conditions.push(...WITH_REMINDER_CONDITIONS);
    }

    return conditions;
  }, [activeFilters]);

  const wordsHook = useWords({
    itemsPerPage: 30,
    autoFetch: true,
    initialPage: urlPage,
    initialSearchTerm: initialSessionTerm,
    extraConditions,
    sort: initialUrlSort,
    searchScope,
  });

  const {
    patchedHook: patchedWordsHook,
    urlSort,
    handleSortChange,
  } = useUrlSyncedEntityList({
    entityListHook: wordsHook,
    sessionSearchKey: SESSION_SEARCH_KEY,
    filtersKey: `${filtersKey}|${searchScope}`,
  });

  const committedTerm = patchedWordsHook.searchTerm.trim();

  const handleNew = () => {
    modalManager.openModal(MODAL_NAMES.ADD);
  };

  const handleCloseAddModal = () => {
    modalManager.closeModal(MODAL_NAMES.ADD);
  };

  const handleWordAdded = () => {
    // The `error` state (rendered by EntityReviewTab) already surfaces a
    // failed reload; refresh() can reject (see useEntityList.refresh), so
    // this is caught to avoid an unhandled promise rejection.
    wordsHook.refresh().catch(() => {});
  };

  const handleQuizSetup = () => {
    modalManager.openModal(MODAL_NAMES.QUIZ_SETUP);
  };

  const handleCloseQuizSetupModal = () => {
    modalManager.closeModal(MODAL_NAMES.QUIZ_SETUP);
  };

  const handleStartQuiz = (config: QuizSetupConfig) => {
    modalManager.closeModal(MODAL_NAMES.QUIZ_SETUP);
    if (config.perCategoryCounts) {
      const params = new URLSearchParams();
      const { red, yellow, green } = config.perCategoryCounts;
      if (red > 0) {
        params.set('red', String(red));
      }
      if (yellow > 0) {
        params.set('yellow', String(yellow));
      }
      if (green > 0) {
        params.set('green', String(green));
      }
      navigate(`/word/quiz?${params.toString()}`);
    } else {
      const params = new URLSearchParams({
        count: String(config.questionCount),
      });
      if (config.selectedFamiliarity && config.selectedFamiliarity.length > 0) {
        params.set('familiarity', config.selectedFamiliarity.join(','));
      }
      navigate(`/word/quiz?${params.toString()}`);
    }
  };

  const handleOpenWordDetailFromSuggestion = (word: Word) => {
    navigate(`/word/${encodeURIComponent(word.word)}`);
  };

  const { pendingWord, isAdding, requestAdd, cancelAdd, confirmAdd } =
    useAddWordFromSearch({
      onAdded: handleOpenWordDetailFromSuggestion,
      onError: showError,
    });

  const sortToolbar = (
    <SortMenu
      options={SORT_OPTIONS}
      value={urlSort}
      onChange={handleSortChange}
      hint={committedTerm ? SORT_WITHIN_MATCHES_HINT : undefined}
    />
  );

  const renderGroupHeader = (word: Word, previous: Word | undefined) => {
    if (!committedTerm) {
      return null;
    }
    const group = getWordMatchGroup(word, committedTerm);
    if (previous && getWordMatchGroup(previous, committedTerm) === group) {
      return null;
    }
    return <SearchGroupHeader label={WORD_MATCH_GROUP_LABELS[group]} />;
  };

  return (
    <>
      <EntityReviewTab
        config={{
          title: 'Word Review',
          entityName: 'Word',
          entityNamePlural: 'Words',
          enableSearch: true,
          enableQuiz: true,
          searchPlaceholder: 'Search words...',
        }}
        actions={{
          onNew: handleNew,
          onQuizSetup: handleQuizSetup,
          onSearch: wordsHook.setSearchTerm,
          onRefresh: () => wordsHook.refresh(),
        }}
        toolbarContent={sortToolbar}
        searchInlineContent={
          <SearchScopeToggle
            value={searchScope}
            narrowScope='word'
            narrowLabel='Word only'
            onChange={setSearchScope}
          />
        }
        quickFiltersContent={
          <QuickFilterBar
            filters={WORD_QUICK_FILTERS}
            activeFilters={activeFilters}
            onToggle={toggleFilter}
          />
        }
        hasActiveFilters={activeFilters.length > 0}
        entityListHook={patchedWordsHook}
        onTotalCountClick={() => setIsStatsOpen(true)}
        addFromSearch={{
          canAdd: term => !hasExactWordMatch(wordsHook.words, term),
          onAdd: requestAdd,
          label: 'Add this word',
        }}
        renderCard={(word, index) => (
          <WordCard
            key={word.id}
            index={index}
            word={word}
            searchTerm={committedTerm}
            onWordUpdated={() => wordsHook.refresh().catch(() => {})}
          />
        )}
        renderGroupHeader={renderGroupHeader}
        additionalContent={
          <>
            {/* Word Stats Modal */}
            {isStatsOpen && (
              <Suspense fallback={<ModalLoadingFallback />}>
                <WordStatsModal
                  isOpen={isStatsOpen}
                  onClose={() => setIsStatsOpen(false)}
                />
              </Suspense>
            )}

            {/* Add Word Modal */}
            <WordFormModal
              isOpen={modalManager.isModalOpen(MODAL_NAMES.ADD)}
              onClose={handleCloseAddModal}
              onWordSaved={handleWordAdded}
              onOpenWordDetail={handleOpenWordDetailFromSuggestion}
              mode='create'
              currentWords={wordsHook.words}
              onError={showError}
              onWarning={showWarning}
            />

            {/* Add-from-search confirmation */}
            <ConfirmationDialog
              isOpen={pendingWord !== null}
              title='Add Word'
              message={`"${pendingWord ?? ''}" was not found in your words. Add it now?`}
              confirmText='Add Word'
              variant='info'
              isConfirming={isAdding}
              onConfirm={confirmAdd}
              onCancel={cancelAdd}
            />

            {/* Quiz Setup Modal */}
            <QuizSetupModal
              isOpen={modalManager.isModalOpen(MODAL_NAMES.QUIZ_SETUP)}
              onClose={handleCloseQuizSetupModal}
              onStartQuiz={handleStartQuiz}
              title='Word Quiz Setup'
              entityName='words'
              enableFamiliaritySelection={true}
            />
          </>
        }
        className={className}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onRemoveToast={removeToast} />
    </>
  );
};
