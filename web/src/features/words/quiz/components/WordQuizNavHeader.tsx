import React from 'react';

import { Word } from '../../../../types/api';
import { FamiliarityBar } from '../../../shared/components/FamiliarityBar';

interface WordQuizNavHeaderProps {
  currentWordIndex: number;
  totalWords: number;
  progress: number;
  isFirstStep: boolean;
  showAnswer: boolean;
  currentWord: Word;
  /** Familiarity to show; defaults to the word's stored level. */
  familiarity?: string;
  onPrev: () => void;
  onNext: () => void;
}

export const WordQuizNavHeader: React.FC<WordQuizNavHeaderProps> = ({
  currentWordIndex,
  totalWords,
  progress,
  isFirstStep,
  showAnswer,
  currentWord,
  familiarity = currentWord.familiarity,
  onPrev,
  onNext,
}) => (
  <div className={`shrink-0 ${showAnswer ? 'mb-2 lg:mb-3' : 'mb-6'}`}>
    {/* Navigation + Progress Bar */}
    <div className='flex items-center gap-3'>
      {/* Prev button */}
      <button
        onClick={onPrev}
        disabled={isFirstStep}
        aria-label='Previous'
        className='glass-panel glass-hover-fill focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-gray-600 transition-colors disabled:cursor-not-allowed disabled:opacity-30 dark:text-gray-300'
      >
        <svg
          className='h-4 w-4'
          fill='none'
          viewBox='0 0 24 24'
          strokeWidth='2'
          stroke='currentColor'
        >
          <path
            strokeLinecap='round'
            strokeLinejoin='round'
            d='M15.75 19.5L8.25 12l7.5-7.5'
          />
        </svg>
      </button>

      {/* Progress info + bar */}
      <div className='flex-1'>
        <div className='mb-2 flex justify-between text-sm text-gray-600 dark:text-gray-400'>
          <span>
            Question {currentWordIndex + 1} of {totalWords}
          </span>
          <span>{Math.round(progress)}% Complete</span>
        </div>
        <div className='glass-progress-track'>
          <div
            className='h-2 w-full origin-left rounded-full bg-primary-500/90 transition-transform duration-300 ease-out'
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>
      </div>

      {/* Next button */}
      <button
        onClick={onNext}
        aria-label='Next'
        className='glass-panel glass-hover-fill focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-gray-600 transition-colors dark:text-gray-300'
      >
        <svg
          className='h-4 w-4'
          fill='none'
          viewBox='0 0 24 24'
          strokeWidth='2'
          stroke='currentColor'
        >
          <path
            strokeLinecap='round'
            strokeLinejoin='round'
            d='M8.25 4.5l7.5 7.5-7.5 7.5'
          />
        </svg>
      </button>
    </div>

    {showAnswer && (
      <div className='mt-2 text-center md:mt-3'>
        {/* Centered Word Display */}
        <h1 className='mb-2 text-4xl font-semibold tracking-tight text-gray-900 md:text-5xl lg:text-6xl dark:text-white'>
          {currentWord.word}
        </h1>

        <FamiliarityBar familiarity={familiarity} className='w-40' />
      </div>
    )}
  </div>
);
