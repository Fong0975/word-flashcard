import React from 'react';
import { useNavigate } from 'react-router-dom';

import { HighlightedText } from '../../components/ui/HighlightedText';
import { Word } from '../../types/api';
import { EntityCard } from '../shared/components/EntityCard';
import { FamiliarityBar } from '../shared/components/FamiliarityBar';

import { getWordMatchSnippet } from './wordSearchMatch';

interface WordCardProps {
  index: number;
  word: Word;
  className?: string;
  onWordUpdated?: () => void;
  /** Committed search keyword; marked in the word and explained when found elsewhere. */
  searchTerm?: string;
}

const MATCH_SOURCE_LABELS = {
  definition: 'In definition',
  notes: 'In notes',
} as const;

export const WordCard: React.FC<WordCardProps> = ({
  index,
  word,
  className = '',
  onWordUpdated,
  searchTerm = '',
}) => {
  const navigate = useNavigate();
  const matchSource = getWordMatchSnippet(word, searchTerm);

  const handleCardClick = () => {
    navigate(`/word/${encodeURIComponent(word.word)}`);
  };

  return (
    <EntityCard
      index={index}
      entity={word}
      config={{
        showSequence: true,
        sequenceStyle: 'simple',
        showLeftIndicator: true,
        leftIndicatorType: 'custom',
      }}
      actions={{
        onClick: handleCardClick,
        onEntityUpdated: onWordUpdated,
      }}
      renderContent={word => (
        <div>
          {/* Word */}
          <h3 className='mb-1 truncate text-lg font-semibold text-gray-900 dark:text-white'>
            <HighlightedText text={word.word} term={searchTerm} />
          </h3>

          {/* Definition count and practise count hint */}
          <p className='text-supporting mt-1 text-xs'>
            {word.definitions.length} definition
            {word.definitions.length !== 1 ? 's' : ''} &middot;{' '}
            {word.count_practise ?? 0} practise
            {(word.count_practise ?? 0) !== 1 ? 's' : ''}
          </p>

          {/* Where the keyword was found when it is not in the word itself */}
          {matchSource && (
            <p className='text-supporting mt-1.5 line-clamp-2 text-xs'>
              <span className='mr-1.5 inline-flex rounded-full bg-primary-100 px-2 py-0.5 text-xs font-medium text-primary-800 dark:bg-primary-400/20 dark:text-primary-200'>
                {MATCH_SOURCE_LABELS[matchSource.kind]}
              </span>
              <HighlightedText text={matchSource.text} term={searchTerm} />
            </p>
          )}
        </div>
      )}
      renderLeftIndicator={word => (
        <FamiliarityBar
          familiarity={word.familiarity}
          orientation='vertical'
          className='mr-4 h-12 w-1.5'
        />
      )}
      className={className}
    />
  );
};
