import React from 'react';

import { WordHeaderProps } from '../types/word-detail';
import { FamiliarityBar } from '../../../shared/components/FamiliarityBar';

import { WordActions } from './WordActions';

export const WordHeader: React.FC<WordHeaderProps> = ({
  word,
  onEdit,
  onDelete,
}) => {
  return (
    <div className='mb-2 border-b border-gray-200 pb-2 lg:pt-2 dark:border-gray-700'>
      {/* Word id and count of definitions */}
      <div className='mb-6 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400'>
        <span>Word ID: {word.id}</span>
        <span>
          {word.definitions?.length || 0} definition(s) &middot;{' '}
          {word.count_practise ?? 0} practise(s)
        </span>
      </div>

      {/* Word Title */}
      <div className='mb-4 text-center'>
        <h1 className='text-4xl font-semibold text-gray-900 dark:text-white'>
          {word.word}
        </h1>
      </div>

      <FamiliarityBar familiarity={word.familiarity} className='mb-4 w-24' />

      <WordActions word={word} onEdit={onEdit} onDelete={onDelete} />
    </div>
  );
};
