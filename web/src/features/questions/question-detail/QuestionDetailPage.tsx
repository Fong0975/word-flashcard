import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

import { apiService } from '../../../lib/api';
import { getApiErrorMessage } from '../../../lib/apiErrorMessage';
import { Question } from '../../../types/api';
import { DetailPageLayout } from '../../../components/layout';
import { QuestionFormModal } from '../question-form/QuestionFormModal';
import { ConfirmationDialog } from '../../../components/ui/ConfirmationDialog';
import { ToastContainer } from '../../../components/ui';
import { useToast } from '../../../hooks/ui/useToast';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import {
  MAX_SHORT_DETAIL_WIDTH,
  NOT_FOUND_DETAIL,
} from '../../../utils/pageTitle';
import { ReminderBanner } from '../../shared/components/ReminderBanner';

import { useQuestionActions } from './hooks/useQuestionActions';
import { useQuestionStats } from './hooks/useQuestionStats';
import {
  QuestionHeader,
  OptionsDisplay,
  PracticeStats,
  AnswerSection,
  QuestionHistorySection,
} from './components';

export const QuestionDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toasts, showError, removeToast } = useToast();

  const [question, setQuestion] = useState<Question | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isAnswerExpanded, setIsAnswerExpanded] = useState(false);

  const fetchQuestion = useCallback(async () => {
    if (!id) {
      return;
    }

    try {
      setIsLoading(true);
      setFetchError(null);
      const q = await apiService.getQuestion(Number(id));
      setQuestion(q);
    } catch (error) {
      setFetchError(getApiErrorMessage(error, 'Failed to load question.'));
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount/id change; loading flag is part of the request lifecycle
    fetchQuestion();
  }, [fetchQuestion]);

  // Applies the response directly rather than refetching, so that clearing the
  // note does not swap the whole page for the loading spinner.
  const handleClearReminder = useCallback(async () => {
    if (!question) {
      return;
    }
    setQuestion(await apiService.updateQuestionReminder(question.id, ''));
  }, [question]);

  const titleDetail = isLoading
    ? undefined
    : fetchError || !question
      ? NOT_FOUND_DETAIL
      : question.question;
  useDocumentTitle('Question', titleDetail, {
    detailPrefix: id ? `#${id}` : undefined,
    maxDetailWidth: MAX_SHORT_DETAIL_WIDTH,
  });

  const stats = useQuestionStats({ question });

  const actions = useQuestionActions({
    question,
    callbacks: {
      onClose: () => navigate('/?tab=questions'),
      onQuestionRefreshed: (updated: Question) => setQuestion(updated),
    },
    onError: showError,
  });

  if (isLoading) {
    return (
      <DetailPageLayout
        onBack={() => navigate('/?tab=questions')}
        body={
          <div className='flex flex-1 items-center justify-center'>
            <div
              role='status'
              aria-label='Loading'
              className='h-12 w-12 animate-spin rounded-full border-b-2 border-primary-500'
            ></div>
          </div>
        }
      />
    );
  }

  if (fetchError || !question) {
    return (
      <DetailPageLayout
        onBack={() => navigate('/?tab=questions')}
        body={
          <div className='flex flex-1 flex-col items-center justify-center'>
            <div className='mb-4 text-6xl'>😕</div>
            <h3 className='mb-2 text-xl font-semibold text-gray-900 dark:text-white'>
              {fetchError || 'Question not found'}
            </h3>
            <button
              type='button'
              onClick={() => navigate('/?tab=questions')}
              className='glass-button-primary mt-4 rounded-md px-6 py-2 text-sm font-medium'
            >
              Back to Home
            </button>
          </div>
        }
      />
    );
  }

  return (
    <>
      <DetailPageLayout
        onBack={() => navigate('/?tab=questions')}
        header={
          <QuestionHeader
            question={question}
            onEdit={actions.handleEdit}
            onCopy={actions.handleCopyQuestion}
            onDelete={actions.handleDeleteQuestion}
          />
        }
        body={
          <div className='space-y-6'>
            {question.reminder && (
              <ReminderBanner
                reminder={question.reminder}
                entityName='question'
                onClear={handleClearReminder}
                onError={showError}
              />
            )}

            <OptionsDisplay options={stats.availableOptions} />

            <PracticeStats
              practiceCount={question.count_practise}
              failureCount={question.count_failure_practise}
              accuracyRate={stats.accuracyRate}
            />

            <AnswerSection
              isExpanded={isAnswerExpanded}
              onToggle={() => setIsAnswerExpanded(prev => !prev)}
              answer={question.answer}
              explanation={question.notes}
              question={question}
            />

            <QuestionHistorySection question={question} />
          </div>
        }
      />

      {/* Edit Question Modal */}
      <QuestionFormModal
        isOpen={actions.isEditModalOpen}
        onClose={actions.handleCloseEditModal}
        onQuestionSaved={actions.handleQuestionUpdated}
        mode='edit'
        question={question}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={actions.deleteConfirmation.showConfirm}
        title='Delete Question'
        message={actions.deleteConfirmation.confirmMessage}
        confirmText='Delete Question'
        variant='danger'
        isConfirming={actions.deleteConfirmation.isDeleting}
        onConfirm={actions.deleteConfirmation.confirmDelete}
        onCancel={actions.deleteConfirmation.cancelDelete}
      />

      <ToastContainer toasts={toasts} onRemoveToast={removeToast} />
    </>
  );
};
