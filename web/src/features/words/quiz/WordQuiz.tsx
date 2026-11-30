import React, { useEffect, useRef, useState } from 'react';

import { WordQuizResult } from '../../../types/api';
import { FamiliarityLevel } from '../../../types/base';
import { QuizLoadingScreen } from '../../shared/components/QuizLoadingScreen';
import { QuizErrorScreen } from '../../shared/components/QuizErrorScreen';
import { useReminderNote } from '../../shared/hooks/useReminderNote';
import { ReminderNoteInput } from '../../shared/components/ReminderNoteInput';
import { NextActionProps } from '../../shared/components/QuizFooterActionButton';
import { apiService } from '../../../lib/api';
import { getApiErrorMessage } from '../../../lib/apiErrorMessage';
import { generateQuizSessionId } from '../../../utils/quizSessionId';
import {
  extractPronunciationUrls,
  isValidAudioUrl,
} from '../../shared/phonetics';

import { WordQuizNavHeader } from './components/WordQuizNavHeader';
import { WordQuestionDisplay } from './components/WordQuestionDisplay';
import { PronunciationControls } from './components/PronunciationControls';
import { WordDefinitionsPanel } from './components/WordDefinitionsPanel';
import { FamiliarityRatingButtons } from './components/FamiliarityRatingButtons';
import { useWordQuizData } from './hooks/useWordQuizData';
import { useWordQuizStep } from './hooks/useWordQuizStep';

interface WordQuizProps {
  selectedFamiliarity: readonly FamiliarityLevel[];
  questionCount: number;
  perCategoryCounts?: { red: number; yellow: number; green: number };
  onQuizComplete: (results: WordQuizResult[]) => void;
  onBackToHome: () => void;
  onError?: (message: string) => void;
  /**
   * Reports the "Show Answer" action for the page footer, or `null` whenever
   * it is unavailable. Must be referentially stable.
   */
  onNextAction?: (action: NextActionProps | null) => void;
  /**
   * Reports the familiarity the surrounding card should glow with: the level
   * being submitted, else the word's latest rating. `undefined` whenever no
   * word is on screen (loading, error, completed, unmounted).
   */
  onFamiliarityGlowChange?: (level: FamiliarityLevel | undefined) => void;
}

export const WordQuiz: React.FC<WordQuizProps> = ({
  selectedFamiliarity,
  questionCount,
  perCategoryCounts,
  onQuizComplete,
  onBackToHome,
  onError,
  onNextAction,
  onFamiliarityGlowChange,
}) => {
  const { state, setState, words, error, setError } = useWordQuizData({
    selectedFamiliarity,
    questionCount,
    perCategoryCounts,
    onError,
  });
  const {
    currentWordIndex,
    currentWord,
    currentFamiliarity,
    showAnswer,
    isFirstStep,
    isLastStep,
    progress,
    decisions,
    recordDecision,
    advance,
    goBack,
    buildAllResults,
  } = useWordQuizStep(words);
  const {
    reminderEnabled,
    reminderText,
    setReminderEnabled,
    setReminderText,
    resetReminder,
    getPendingReminder,
  } = useReminderNote();

  const [isProcessing, setIsProcessing] = useState(false);
  const [processingLevel, setProcessingLevel] =
    useState<FamiliarityLevel | null>(null);
  // Generated once per quiz attempt so the backend can tell a resubmission
  // (navigating back and re-rating an already-answered word) apart from a
  // new practice event.
  const [quizSessionId] = useState(() => generateQuizSessionId());

  const isWordOnScreen = state === 'quiz' && !error && !!currentWord;
  const glowLevel = isWordOnScreen
    ? (processingLevel ?? currentFamiliarity)
    : undefined;

  useEffect(() => {
    onFamiliarityGlowChange?.(glowLevel);
  }, [glowLevel, onFamiliarityGlowChange]);

  useEffect(
    () => () => onFamiliarityGlowChange?.(undefined),
    [onFamiliarityGlowChange],
  );

  const completeQuiz = (extraDecisions?: Record<number, FamiliarityLevel>) => {
    const allResults = buildAllResults(extraDecisions);
    setState('completed');
    onQuizComplete(allResults);
  };

  // Handle familiarity selection — calls API, records decision, advances step
  const handleFamiliaritySelect = async (newFamiliarity: FamiliarityLevel) => {
    if (isProcessing) {
      return;
    }

    const pendingReminder = getPendingReminder();

    setIsProcessing(true);
    setProcessingLevel(newFamiliarity);

    try {
      await apiService.updateWordFields(currentWord.id, {
        word: currentWord.word,
        familiarity: newFamiliarity,
        increment_count_practise: true,
        quiz_session_id: quizSessionId,
        ...(pendingReminder !== undefined ? { reminder: pendingReminder } : {}),
      });

      recordDecision(currentWordIndex, newFamiliarity);
      resetReminder();

      if (isLastStep) {
        completeQuiz({ [currentWordIndex]: newFamiliarity });
      } else {
        advance();
      }
    } catch (error) {
      const errorMessage = getApiErrorMessage(error, 'Failed to update word.');
      setError(errorMessage);
      if (onError) {
        onError('Failed to update word familiarity: ' + errorMessage);
      }
    } finally {
      setIsProcessing(false);
      setProcessingLevel(null);
    }
  };

  const handleNext = () => {
    if (isProcessing) {
      return;
    }

    setIsProcessing(true);

    if (!showAnswer) {
      // Question page → show answer
      advance();
    } else if (isLastStep) {
      // Last answer page → treat as maintain, complete quiz
      completeQuiz();
    } else {
      // Answer page → record maintain if not yet decided, advance to next question
      if (decisions[currentWordIndex] === undefined) {
        recordDecision(currentWordIndex, currentWord.familiarity);
      }
      resetReminder();
      advance();
    }

    setIsProcessing(false);
  };

  const handlePrev = () => {
    if (!isFirstStep) {
      resetReminder();
      goBack();
    }
  };

  // handleNext is recreated on every render. Reporting it directly would update
  // the page's state on every render and loop, so the reported action calls it
  // through a ref instead.
  const handleNextRef = useRef(handleNext);
  useEffect(() => {
    handleNextRef.current = handleNext;
  });

  const canShowAnswer = isWordOnScreen && !showAnswer;

  useEffect(() => {
    onNextAction?.(
      canShowAnswer
        ? {
            onClick: () => handleNextRef.current(),
            label: 'Show Answer',
            disabled: isProcessing,
            className:
              'glass-button-primary w-full rounded-lg px-8 py-3 font-medium md:text-lg',
          }
        : null,
    );
  }, [onNextAction, canShowAnswer, isProcessing]);

  useEffect(() => () => onNextAction?.(null), [onNextAction]);

  if (error) {
    return (
      <QuizErrorScreen
        error={error}
        onRetry={() => setError(null)}
        onBackToHome={onBackToHome}
      />
    );
  }

  if (state === 'loading') {
    return <QuizLoadingScreen />;
  }

  if (state === 'quiz' && currentWord) {
    const pronunciationUrls = currentWord.definitions?.[0]?.phonetics
      ? extractPronunciationUrls(currentWord.definitions[0].phonetics)
      : { uk: null, us: null };
    const hasUkUrl =
      !!pronunciationUrls.uk && isValidAudioUrl(pronunciationUrls.uk);
    const hasUsUrl =
      !!pronunciationUrls.us && isValidAudioUrl(pronunciationUrls.us);

    return (
      <div className='flex min-h-0 flex-1 flex-col overflow-hidden'>
        {glowLevel && <span className='sr-only'>Familiarity: {glowLevel}</span>}
        <WordQuizNavHeader
          currentWordIndex={currentWordIndex}
          totalWords={words.length}
          progress={progress}
          isFirstStep={isFirstStep}
          showAnswer={showAnswer}
          currentWord={currentWord}
          familiarity={glowLevel}
          onPrev={handlePrev}
          onNext={handleNext}
        />

        {!showAnswer ? (
          // Stage 1: Word display only
          <div className='mx-auto flex w-full max-w-4xl flex-1 flex-col overflow-y-auto'>
            <WordQuestionDisplay
              word={currentWord}
              familiarity={glowLevel}
              pronunciationUrls={pronunciationUrls}
              hasUkUrl={hasUkUrl}
              hasUsUrl={hasUsUrl}
            />
          </div>
        ) : (
          // Stage 2: Word details and familiarity selection
          <div className='min-h-0 flex-1 overflow-y-auto'>
            <div className='mx-auto max-w-4xl'>
              {/* Word Display */}
              <div className='mb-8 text-center'>
                <p className='text-supporting mb-4 text-xs'>
                  Practice #{currentWord.count_practise + 1}
                </p>
                {/* Pronunciation buttons */}
                <PronunciationControls
                  word={currentWord.word}
                  pronunciationUrls={pronunciationUrls}
                  hasUkUrl={hasUkUrl}
                  hasUsUrl={hasUsUrl}
                  className='mb-4 flex items-center justify-center space-x-4'
                />
              </div>

              {/* Word Details */}
              <WordDefinitionsPanel definitions={currentWord.definitions} />

              {/* Reminder Note Section */}
              <ReminderNoteInput
                description='Have a note to remember? Set a reminder before rating.'
                enabled={reminderEnabled}
                text={reminderText}
                onEnabledChange={setReminderEnabled}
                onTextChange={setReminderText}
              />

              <div className='mb-6 text-center'>
                <p className='text-gray-600 lg:text-lg dark:text-gray-400'>
                  How familiar are you with this word?
                </p>
              </div>

              {/* Familiarity Buttons */}
              <FamiliarityRatingButtons
                onSelect={handleFamiliaritySelect}
                disabled={isProcessing}
                loadingLevel={processingLevel}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className='mx-auto max-w-2xl py-12 text-center'>
      <h3 className='mb-2 text-xl font-semibold text-gray-900 dark:text-white'>
        Quiz Completed
      </h3>
    </div>
  );
};
