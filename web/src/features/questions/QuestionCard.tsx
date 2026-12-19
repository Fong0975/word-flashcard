import React from 'react';
import { useNavigate } from 'react-router-dom';

import { HighlightedText } from '../../components/ui/HighlightedText';
import { Question } from '../../types/api';
import { EntityCard } from '../shared/components/EntityCard';
import { getAccuracyTextColor } from '../shared/constants/quiz';

import { AccuracyBar } from './AccuracyBar';
import {
  HIDDEN_MATCH_LABELS,
  getHiddenMatchSnippet,
} from './questionSearchMatch';
import { calculateAccuracyRate } from './question-detail/utils/accuracyCalculation';
import { getAvailableOptions } from './question-detail/utils/optionHelpers';

interface QuestionCardProps {
  index: number;
  question: Question;
  className?: string;
  /** Committed search keyword; marked in the question and options, and explained when found only in the notes or reference. */
  searchTerm?: string;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({
  index,
  question,
  className = '',
  searchTerm = '',
}) => {
  const navigate = useNavigate();

  const handleCardClick = () => {
    navigate(`/question/${question.id}`);
  };

  const availableOptions = getAvailableOptions(question);
  const hiddenMatch = getHiddenMatchSnippet(question, searchTerm);
  const accuracyRate = calculateAccuracyRate(
    question.count_practise,
    question.count_failure_practise,
  );
  const isPracticed = question.count_practise > 0;
  const statsTextColor = isPracticed
    ? getAccuracyTextColor(accuracyRate)
    : 'text-supporting';

  return (
    <EntityCard
      index={index}
      entity={question}
      config={{
        showSequence: false, // We'll handle the sequence ourselves
        sequenceStyle: 'detailed',
        showLeftIndicator: false,
        showRightArrow: false, // We'll handle the arrow ourselves
      }}
      actions={{
        onClick: handleCardClick,
      }}
      renderContent={question => (
        <div className='w-full pb-1'>
          {/* Header Row: Index on left, arrow on right */}
          <div className='mb-4 flex items-center justify-between border-b border-gray-100 pb-2 dark:border-gray-700'>
            {/* Index Number. The label and the number differ in font family and
                size, so they share a baseline instead of a center line. */}
            <div className='flex items-baseline'>
              <span className='mr-1 text-xs font-semibold text-primary-700 dark:text-primary-400'>
                No.
              </span>
              <span className='text-supporting font-mono text-base font-semibold tabular-nums transition-colors group-hover:text-primary-600 dark:group-hover:text-primary-400'>
                {index}
              </span>
            </div>

            {/* Enter Detail Arrow */}
            <div className='shrink-0'>
              <svg
                className='text-subtle h-5 w-5 transition-colors group-hover:text-primary-500 dark:group-hover:text-primary-400'
                fill='none'
                viewBox='0 0 24 24'
                strokeWidth='2'
                stroke='currentColor'
              >
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  d='M9 5l7 7-7 7'
                />
              </svg>
            </div>
          </div>

          {/* Question Content - Full Width */}
          <div className='mb-4'>
            <h3 className='text-lg leading-relaxed font-semibold text-gray-900 dark:text-white'>
              <HighlightedText text={question.question} term={searchTerm} />
            </h3>
          </div>

          {/* Options - Responsive Layout */}
          <div className={hiddenMatch ? 'mb-3' : 'mb-8'}>
            <div className='grid grid-cols-1 gap-2 md:grid-cols-2'>
              {availableOptions.map(option => (
                <div
                  key={option.key}
                  className='flex items-center space-x-2 rounded-lg bg-gray-50 p-2 text-sm dark:bg-gray-700/50'
                >
                  <span className='inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-medium text-gray-700 dark:bg-gray-700 dark:text-gray-300'>
                    {option.key}
                  </span>
                  <span className='leading-relaxed text-gray-600 dark:text-gray-300'>
                    <HighlightedText text={option.value} term={searchTerm} />
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Where the keyword was found when the card does not show it itself */}
          {hiddenMatch && (
            <p className='text-supporting mb-8 line-clamp-2 text-xs'>
              <span className='mr-1.5 inline-flex rounded-full bg-primary-100 px-2 py-0.5 text-xs font-medium text-primary-800 dark:bg-primary-400/20 dark:text-primary-200'>
                {HIDDEN_MATCH_LABELS[hiddenMatch.kind]}
              </span>
              <HighlightedText text={hiddenMatch.text} term={searchTerm} />
            </p>
          )}

          {/* Statistics */}
          <div
            data-testid='question-stats'
            className={`flex items-center justify-between text-sm ${statsTextColor}`}
          >
            {/* Practice count */}
            <div>
              Practices:{' '}
              <span className='font-medium'>{question.count_practise}</span>
              {question.count_failure_practise > 0 && (
                <span> / Errors: {question.count_failure_practise}</span>
              )}
            </div>

            <div className='font-medium'>
              {isPracticed ? `Accuracy ${accuracyRate}%` : 'No Practice'}
            </div>
          </div>

          {/* Laid over the card's bottom border (hence the -1px insets), with
              the card's own corner radius so the bar follows both bottom
              corners. */}
          <AccuracyBar
            accuracyRate={isPracticed ? accuracyRate : null}
            className='absolute -inset-x-px -bottom-px h-1.5 rounded-t-none rounded-b-xl'
          />
        </div>
      )}
      className={`relative ${className}`}
    />
  );
};
