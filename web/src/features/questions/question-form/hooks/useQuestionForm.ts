import { useState, useCallback } from 'react';

import { useSyncOnChange } from '../../../../hooks/ui/useSyncOnChange';
import { Question } from '../../../../types/api';
import { useReminderNote } from '../../../shared/hooks/useReminderNote';
import { QuestionFormData, AnswerOption } from '../types';
import { validateQuestionForm } from '../utils';

interface UseQuestionFormProps {
  mode: 'create' | 'edit';
  question?: Question;
  isOpen: boolean;
}

const createEmptyFormData = (): QuestionFormData => ({
  question: '',
  answer: '',
  options: {
    A: '',
    B: '',
    C: '',
    D: '',
  },
  notes: '',
  reference: '',
});

/**
 * Returns the form data the form starts from: the question being edited, or
 * a blank form when creating (or when edit mode has no question yet).
 *
 * @param mode - Whether the form creates a new question or edits an existing one
 * @param question - The question being edited, if any
 * @returns The starting form data
 */
const getInitialFormData = (
  mode: 'create' | 'edit',
  question?: Question,
): QuestionFormData =>
  mode === 'edit' && question
    ? {
        question: question.question,
        answer: question.answer,
        options: {
          A: question.option_a,
          B: question.option_b || '',
          C: question.option_c || '',
          D: question.option_d || '',
        },
        notes: question.notes,
        reference: question.reference,
      }
    : createEmptyFormData();

/**
 * Returns the reminder note the form starts from: that of the question being
 * edited, or blank when creating.
 *
 * @param mode - Whether the form creates a new question or edits an existing one
 * @param question - The question being edited, if any
 * @returns The starting reminder note
 */
const getInitialReminder = (
  mode: 'create' | 'edit',
  question?: Question,
): string => (mode === 'edit' ? (question?.reminder ?? '') : '');

/**
 * Checks whether two form data values hold the same content.
 *
 * @param a - First form data
 * @param b - Second form data
 * @returns True when every field matches
 */
const isSameFormData = (a: QuestionFormData, b: QuestionFormData): boolean =>
  a.question === b.question &&
  a.answer === b.answer &&
  a.options.A === b.options.A &&
  a.options.B === b.options.B &&
  a.options.C === b.options.C &&
  a.options.D === b.options.D &&
  (a.notes ?? '') === (b.notes ?? '') &&
  (a.reference ?? '') === (b.reference ?? '');

export const useQuestionForm = ({
  mode,
  question,
  isOpen,
}: UseQuestionFormProps) => {
  const [formData, setFormData] =
    useState<QuestionFormData>(createEmptyFormData);
  const {
    reminderEnabled,
    reminderText,
    effectiveReminder,
    setReminderEnabled,
    setReminderText,
    initReminder,
    resetReminder,
  } = useReminderNote();

  // Initialize form values when modal opens or question changes
  useSyncOnChange([mode, question, isOpen], () => {
    if ((mode === 'edit' && question) || mode === 'create') {
      setFormData(getInitialFormData(mode, question));
      initReminder(getInitialReminder(mode, question));
    }
  });

  // Form field handlers
  const handleQuestionChange = useCallback((value: string) => {
    setFormData(prev => ({ ...prev, question: value }));
  }, []);

  const handleAnswerChange = useCallback((value: string) => {
    setFormData(prev => ({ ...prev, answer: value }));
  }, []);

  const handleOptionChange = useCallback(
    (option: AnswerOption, value: string) => {
      setFormData(prev => ({
        ...prev,
        options: {
          ...prev.options,
          [option]: value,
        },
      }));
    },
    [],
  );

  const handleNotesChange = useCallback((value: string) => {
    setFormData(prev => ({ ...prev, notes: value }));
  }, []);

  const handleReferenceChange = useCallback((value: string) => {
    setFormData(prev => ({ ...prev, reference: value }));
  }, []);

  const setReferenceFromTemplate = useCallback((templateText: string) => {
    setFormData(prev => ({
      ...prev,
      reference: templateText,
    }));
  }, []);

  // Reset form
  const resetForm = useCallback(() => {
    setFormData(createEmptyFormData());
    resetReminder();
  }, [resetReminder]);

  // Form validation
  const validationError = validateQuestionForm(formData);
  const isValid = validationError === null;

  // The reminder is compared against what submitting would actually send, so
  // that ticking its checkbox without typing a note does not count as a change.
  const isDirty =
    !isSameFormData(formData, getInitialFormData(mode, question)) ||
    effectiveReminder !== getInitialReminder(mode, question).trim();

  return {
    formData,
    isValid,
    isDirty,
    validationError,
    reminderState: { reminderEnabled, reminderText },
    effectiveReminder,
    handlers: {
      handleQuestionChange,
      handleAnswerChange,
      handleOptionChange,
      handleNotesChange,
      handleReferenceChange,
      setReferenceFromTemplate,
      handleReminderEnabledChange: setReminderEnabled,
      handleReminderTextChange: setReminderText,
    },
    resetForm,
  };
};
