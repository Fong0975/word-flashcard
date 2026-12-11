import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { apiService } from '../../../lib/api';
import { getApiErrorMessage } from '../../../lib/apiErrorMessage';
import { DetailPageLayout } from '../../../components/layout';
import { MarkdownEditorField } from '../../../components/ui/markdown-editor/MarkdownEditorField';
import { UnsavedChangesDialog } from '../../../components/ui/UnsavedChangesDialog';
import { useTemplateButtons } from '../../../hooks/shared';
import { useUnsavedChangesGuard } from '../../../hooks/ui/useUnsavedChangesGuard';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';

export const NoteCreatePage: React.FC = () => {
  const navigate = useNavigate();
  useDocumentTitle('New Note');

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const { templateButtonsConfig } = useTemplateButtons({
    configFileName: 'noteContentButtonsConfig.json',
  });

  const unsavedChangesGuard = useUnsavedChangesGuard({
    isDirty: title.trim() !== '' || content.trim() !== '',
    // Replaces the create form so back does not return to an empty draft.
    onLeave: () => navigate('/?tab=notes', { replace: true }),
  });

  const handleSave = async () => {
    /* istanbul ignore next -- unreachable: Save button is disabled when title is empty */
    if (!title.trim()) {
      return;
    }

    try {
      setIsSaving(true);
      setSaveError(null);
      const created = await apiService.createNote({
        title: title.trim(),
        content,
      });
      // The form is still dirty here, so the guard must not intercept the
      // redirect to the note it just created.
      unsavedChangesGuard.runUnguarded(() =>
        navigate(`/note/${created.id}`, { replace: true }),
      );
    } catch (error) {
      setSaveError(getApiErrorMessage(error, 'Failed to create note.'));
      setIsSaving(false);
    }
  };

  const header = (
    <input
      type='text'
      value={title}
      onChange={e => setTitle(e.target.value)}
      placeholder='Note title'
      className='glass-input w-full px-3 py-2 text-lg font-semibold'
      autoFocus
    />
  );

  const body = (
    <div className='flex min-h-0 flex-1 flex-col gap-3'>
      <MarkdownEditorField
        value={content}
        onChange={setContent}
        placeholder='Write your note...'
        heightMode='flex'
        fontMono
        rows={20}
        templateButtons={templateButtonsConfig}
      />
      <div className='flex items-center gap-2'>
        <button
          type='button'
          onClick={handleSave}
          disabled={isSaving || !title.trim()}
          className='glass-button-primary rounded-lg px-4 py-2 text-sm font-medium'
        >
          {isSaving ? 'Saving...' : 'Save'}
        </button>
        {saveError && <p className='text-error text-xs'>{saveError}</p>}
      </div>
    </div>
  );

  return (
    <>
      <DetailPageLayout
        onBack={unsavedChangesGuard.requestLeave}
        header={header}
        body={body}
      />
      <UnsavedChangesDialog
        isOpen={unsavedChangesGuard.showConfirm}
        onConfirm={unsavedChangesGuard.confirmLeave}
        onCancel={unsavedChangesGuard.cancelLeave}
      />
    </>
  );
};
