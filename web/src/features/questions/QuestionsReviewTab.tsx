import React, { lazy, Suspense, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { useQuestions } from '../../hooks/useQuestions';
import {
  useModalManager,
  MODAL_NAMES,
} from '../../hooks/shared/useModalManager';
import { EntityReviewTab } from '../shared/components/EntityReviewTab';
import { useUrlSyncedEntityList } from '../shared/hooks/useUrlSyncedEntityList';
import { useQuickFilters } from '../shared/hooks/useQuickFilters';
import { QuickFilterBar } from '../shared/components/QuickFilterBar';
import { SortMenu } from '../shared/components/SortMenu';
import { SearchGroupHeader } from '../shared/components/SearchGroupHeader';
import { SearchScopeToggle } from '../shared/components/SearchScopeToggle';
import { useSearchScope } from '../shared/hooks/useSearchScope';
import {
  WITH_REMINDER_CONDITIONS,
  WITH_REMINDER_FILTER,
} from '../shared/constants/reminder';
import { QuizSetupModal } from '../shared/components/QuizSetupModal';
import { ModalLoadingFallback } from '../../components/ui/ModalLoadingFallback';
import { Question } from '../../types/api';

import { QuestionCard } from './QuestionCard';
import {
  QUESTION_MATCH_GROUP_LABELS,
  getQuestionMatchGroup,
} from './questionSearchMatch';
import { QuestionFormModal } from './question-form/QuestionFormModal';

// Pulls in `recharts`, so it's only downloaded once the stats modal is
// actually opened rather than as part of the main bundle.
const QuestionStatsModal = lazy(() =>
  import('./QuestionStatsModal').then(m => ({
    default: m.QuestionStatsModal,
  })),
);

const SESSION_SEARCH_KEY = 'question-review-search';
const SESSION_QUICK_FILTERS_KEY = 'question-review-quick-filters';
const SESSION_SEARCH_SCOPE_KEY = 'question-review-search-scope';

const SORT_WITHIN_MATCHES_HINT =
  'Best matches first, then sorted within groups';

const QUESTION_QUICK_FILTERS = [WITH_REMINDER_FILTER];

const SORT_OPTIONS = [
  { label: 'Default', value: '' },
  {
    label: 'Familiarity (reversed)',
    value: '-(count_failure_practise/count_practise),-count_failure_practise',
  },
  { label: 'Practice count', value: 'count_practise' },
  { label: 'Practice count (reversed)', value: '-count_practise' },
] as const;

interface QuestionsReviewTabProps {
  className?: string;
}

export const QuestionsReviewTab: React.FC<QuestionsReviewTabProps> = ({
  className = '',
}) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const modalManager = useModalManager();
  const [isStatsOpen, setIsStatsOpen] = useState(false);

  const { activeFilters, toggleFilter, filtersKey } = useQuickFilters(
    SESSION_QUICK_FILTERS_KEY,
  );

  const { scope: searchScope, setScope: setSearchScope } =
    useSearchScope<'question'>(SESSION_SEARCH_SCOPE_KEY, 'question');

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

  // Memoized because a new reference would rebuild the search on every render
  const extraConditions = useMemo(
    () =>
      activeFilters.includes(WITH_REMINDER_FILTER.key)
        ? WITH_REMINDER_CONDITIONS
        : undefined,
    [activeFilters],
  );

  const questionsHook = useQuestions({
    itemsPerPage: 20,
    autoFetch: true,
    initialPage: urlPage,
    initialSearchTerm: initialSessionTerm,
    extraConditions,
    sort: initialUrlSort,
    searchScope,
  });

  const {
    patchedHook: patchedQuestionsHook,
    urlSort,
    handleSortChange,
  } = useUrlSyncedEntityList({
    entityListHook: questionsHook,
    sessionSearchKey: SESSION_SEARCH_KEY,
    filtersKey: `${filtersKey}|${searchScope}`,
  });

  const committedTerm = patchedQuestionsHook.searchTerm.trim();

  const handleNew = () => {
    modalManager.openModal(MODAL_NAMES.ADD);
  };

  const handleCloseAddModal = () => {
    modalManager.closeModal(MODAL_NAMES.ADD);
  };

  // Refresh the list; if a new question was created, navigate to its detail page.
  const handleQuestionAdded = (newQuestion?: Question) => {
    // The `error` state (rendered by EntityReviewTab) already surfaces a
    // failed reload; refresh() can reject (see useEntityList.refresh), so
    // this is caught to avoid an unhandled promise rejection.
    questionsHook.refresh().catch(() => {});
    if (newQuestion) {
      navigate(`/question/${newQuestion.id}`);
    }
  };

  const handleQuizSetup = () => {
    modalManager.openModal(MODAL_NAMES.QUIZ_SETUP);
  };

  const handleCloseQuizSetupModal = () => {
    modalManager.closeModal(MODAL_NAMES.QUIZ_SETUP);
  };

  const handleStartQuiz = (config: { questionCount: number }) => {
    modalManager.closeModal(MODAL_NAMES.QUIZ_SETUP);
    navigate(`/question/quiz?count=${config.questionCount}`);
  };

  const sortToolbar = (
    <SortMenu
      options={SORT_OPTIONS}
      value={urlSort}
      onChange={handleSortChange}
      hint={committedTerm ? SORT_WITHIN_MATCHES_HINT : undefined}
    />
  );

  const renderGroupHeader = (
    question: Question,
    previous: Question | undefined,
  ) => {
    if (!committedTerm) {
      return null;
    }
    const group = getQuestionMatchGroup(question, committedTerm);
    if (previous && getQuestionMatchGroup(previous, committedTerm) === group) {
      return null;
    }
    return <SearchGroupHeader label={QUESTION_MATCH_GROUP_LABELS[group]} />;
  };

  return (
    <EntityReviewTab
      config={{
        title: 'Question Review',
        entityName: 'Question',
        entityNamePlural: 'Questions',
        enableSearch: true,
        searchPlaceholder: 'Search questions, options and notes...',
        enableQuiz: true,
      }}
      actions={{
        onNew: handleNew,
        onQuizSetup: handleQuizSetup,
        onRefresh: () => questionsHook.refresh(),
      }}
      toolbarContent={sortToolbar}
      searchInlineContent={
        <SearchScopeToggle
          value={searchScope}
          narrowScope='question'
          narrowLabel='Question only'
          onChange={setSearchScope}
        />
      }
      quickFiltersContent={
        <QuickFilterBar
          filters={QUESTION_QUICK_FILTERS}
          activeFilters={activeFilters}
          onToggle={toggleFilter}
        />
      }
      hasActiveFilters={activeFilters.length > 0}
      entityListHook={patchedQuestionsHook}
      onTotalCountClick={() => setIsStatsOpen(true)}
      renderCard={(question, index) => (
        <QuestionCard
          key={question.id}
          index={index}
          question={question}
          searchTerm={committedTerm}
        />
      )}
      renderGroupHeader={renderGroupHeader}
      additionalContent={
        <>
          {/* Question Stats Modal */}
          {isStatsOpen && (
            <Suspense fallback={<ModalLoadingFallback />}>
              <QuestionStatsModal
                isOpen={isStatsOpen}
                onClose={() => setIsStatsOpen(false)}
              />
            </Suspense>
          )}

          {/* Add Question Modal */}
          <QuestionFormModal
            isOpen={modalManager.isModalOpen(MODAL_NAMES.ADD)}
            onClose={handleCloseAddModal}
            onQuestionSaved={handleQuestionAdded}
            mode='create'
          />

          {/* Quiz Setup Modal */}
          <QuizSetupModal
            isOpen={modalManager.isModalOpen(MODAL_NAMES.QUIZ_SETUP)}
            onClose={handleCloseQuizSetupModal}
            onStartQuiz={handleStartQuiz}
            title='Question Quiz Setup'
            entityName='questions'
            enableFamiliaritySelection={false}
            defaultQuestionCount={10}
          />
        </>
      }
      className={className}
    />
  );
};
