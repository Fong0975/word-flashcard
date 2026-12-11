import React, { useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

import { apiService } from '../../../lib/api';
import { Word, WordDefinition } from '../../../types/api';
import { DetailPageLayout } from '../../../components/layout';
import { ToastContainer } from '../../../components/ui';
import { StatusIcon } from '../../../components/ui/icons/StatusIcon';
import { useToast } from '../../../hooks/ui/useToast';
import { useAsyncResource } from '../../../hooks/useAsyncResource';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { NOT_FOUND_DETAIL } from '../../../utils/pageTitle';
import { WordFormModal } from '../word-form';
import { DefinitionFormModal } from '../definition-form';
import { createExactWordSearchFilter } from '../word-form/utils';
import { ReminderBanner } from '../../shared/components/ReminderBanner';
import { ExternalDictionaryState } from '../definition-form/hooks/useDictionaryData';
import { CambridgeApiResponse } from '../definition-form/types';

import { useWordActions } from './hooks/useWordActions';
import { useDefinitionActions } from './hooks/useDefinitionActions';
import { WordHeader } from './components/WordHeader';
import { DefinitionsList } from './components/DefinitionsList';
import { WordDeleteConfirmation } from './components/WordDeleteConfirmation';
import { WordHistorySection } from './components/WordHistorySection';

export const WordDetailPage: React.FC = () => {
  const { wordText } = useParams<{ wordText: string }>();
  const navigate = useNavigate();
  const { toasts, showError, removeToast } = useToast();

  const {
    data: word,
    isLoading,
    error: fetchError,
    refetch: fetchWord,
  } = useAsyncResource<Word>({
    enabled: Boolean(wordText),
    requestKey: wordText,
    fetcher: async () => {
      const results = await apiService.searchWords({
        searchFilter: createExactWordSearchFilter(wordText ?? ''),
        limit: 1,
      });
      if (results.length === 0) {
        throw new Error('Word not found');
      }
      return results[0];
    },
    errorMessage: 'Failed to load word.',
  });

  const [isDefinitionAddModalOpen, setIsDefinitionAddModalOpen] =
    useState(false);
  const [isDefinitionEditModalOpen, setIsDefinitionEditModalOpen] =
    useState(false);
  const [editingDefinition, setEditingDefinition] =
    useState<WordDefinition | null>(null);

  const [sharedDictionaryData, setSharedDictionaryData] =
    useState<CambridgeApiResponse | null>(null);
  const [sharedIsLoadingDictionary, setSharedIsLoadingDictionary] =
    useState(false);
  const [sharedDictionaryError, setSharedDictionaryError] = useState<
    string | null
  >(null);
  const [sharedIsCollapsed, setSharedIsCollapsed] = useState(true);

  const sharedDictionaryState: ExternalDictionaryState = {
    dictionaryData: sharedDictionaryData,
    isLoadingDictionary: sharedIsLoadingDictionary,
    dictionaryError: sharedDictionaryError,
    isCollapsed: sharedIsCollapsed,
    setDictionaryData: setSharedDictionaryData,
    setIsLoadingDictionary: setSharedIsLoadingDictionary,
    setDictionaryError: setSharedDictionaryError,
    setIsCollapsed: setSharedIsCollapsed,
  };

  // While loading, the URL param stands in for the word so the tab is
  // identifiable straight away.
  const titleDetail = isLoading
    ? wordText
    : fetchError || !word
      ? NOT_FOUND_DETAIL
      : word.word;
  useDocumentTitle('Word', titleDetail);

  const handleClearReminder = useCallback(async () => {
    if (!word) {
      return;
    }
    await apiService.updateWordFields(word.id, {
      word: word.word,
      familiarity: word.familiarity,
      reminder: '',
    });
    fetchWord();
  }, [word, fetchWord]);

  const handleWordSaved = useCallback(
    (newWordText?: string) => {
      if (newWordText && newWordText !== wordText) {
        navigate(`/word/${encodeURIComponent(newWordText)}`);
      } else {
        fetchWord();
      }
    },
    [wordText, navigate, fetchWord],
  );

  const wordActions = useWordActions({
    word,
    callbacks: { onEdit: () => {}, onDelete: () => {} },
    onClose: () => navigate('/'),
    onError: showError,
  });

  const definitionActions = useDefinitionActions({
    callbacks: {
      onEdit: (definition: WordDefinition) => {
        setSharedIsCollapsed(true);
        setEditingDefinition(definition);
        setIsDefinitionEditModalOpen(true);
      },
      onDelete: () => {},
      onWordUpdated: fetchWord,
    },
    onError: showError,
  });

  const handleAddDefinition = () => {
    setSharedIsCollapsed(true);
    setIsDefinitionAddModalOpen(true);
  };

  const handleCloseDefinitionModal = () => {
    setIsDefinitionAddModalOpen(false);
    setIsDefinitionEditModalOpen(false);
    setEditingDefinition(null);
  };

  if (isLoading) {
    return (
      <DetailPageLayout
        onBack={() => navigate('/')}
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

  if (fetchError || !word) {
    return (
      <DetailPageLayout
        onBack={() => navigate('/')}
        body={
          <div className='flex flex-1 flex-col items-center justify-center'>
            <StatusIcon name='error' tone='error' className='mb-4' />
            <h3 className='mb-2 text-xl font-semibold text-gray-900 dark:text-white'>
              {fetchError || 'Word not found'}
            </h3>
            <button
              type='button'
              onClick={() => navigate('/')}
              className='glass-button-primary mt-4 rounded-lg px-6 py-2 text-sm font-medium'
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
        onBack={() => navigate('/')}
        header={
          <WordHeader
            word={word}
            onEdit={wordActions.handleEdit}
            onDelete={wordActions.handleDeleteWord}
          />
        }
        body={
          <>
            {word.reminder && (
              <ReminderBanner
                reminder={word.reminder}
                entityName='word'
                onClear={handleClearReminder}
                onError={showError}
                className='mb-4'
              />
            )}
            <DefinitionsList
              definitions={word.definitions || []}
              wordText={word.word}
              onEdit={definitionActions.handleEditDefinition}
              onDelete={definitionActions.handleDeleteDefinition}
              onAddNew={handleAddDefinition}
            />
            <div className='mt-6'>
              <WordHistorySection word={word} />
            </div>
          </>
        }
      />

      {/* Edit Word Modal */}
      <WordFormModal
        isOpen={wordActions.isEditModalOpen}
        onClose={wordActions.handleCloseEditModal}
        onWordSaved={handleWordSaved}
        onOpenWordDetail={undefined}
        mode='edit'
        word={word}
      />

      {/* Delete Word Confirmation Dialog */}
      <WordDeleteConfirmation
        word={word}
        isOpen={wordActions.showDeleteConfirm}
        onConfirm={wordActions.handleDeleteWordConfirm}
        onCancel={wordActions.handleDeleteWordCancel}
      />

      {/* Definition Form Modal for Adding */}
      <DefinitionFormModal
        isOpen={isDefinitionAddModalOpen}
        onClose={handleCloseDefinitionModal}
        onDefinitionAdded={fetchWord}
        wordId={word.id}
        wordText={word.word}
        mode='add'
        definition={null}
        shouldResetDictionaryOnClose={false}
        externalDictionaryState={sharedDictionaryState}
      />

      {/* Definition Form Modal for Editing */}
      <DefinitionFormModal
        isOpen={isDefinitionEditModalOpen}
        onClose={handleCloseDefinitionModal}
        onDefinitionUpdated={fetchWord}
        wordId={word.id}
        wordText={word.word}
        mode='edit'
        definition={editingDefinition}
        shouldResetDictionaryOnClose={false}
        externalDictionaryState={sharedDictionaryState}
      />

      <ToastContainer toasts={toasts} onRemoveToast={removeToast} />
    </>
  );
};
