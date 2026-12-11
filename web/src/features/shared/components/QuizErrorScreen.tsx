import React from 'react';

import { StatusIcon } from '../../../components/ui/icons/StatusIcon';

interface QuizErrorScreenProps {
  error: string;
  onRetry: () => void;
  onBackToHome: () => void;
}

export const QuizErrorScreen: React.FC<QuizErrorScreenProps> = ({
  error,
  onRetry,
  onBackToHome,
}) => (
  <div className='flex flex-1 flex-col items-center justify-center text-center'>
    <StatusIcon name='failure' tone='error' className='mb-4' />
    <h3 className='mb-2 text-xl font-semibold text-gray-900 dark:text-white'>
      Error
    </h3>
    <p className='mb-6 text-gray-600 dark:text-gray-300'>{error}</p>
    <div className='flex justify-center gap-3'>
      <button
        onClick={onRetry}
        className='glass-button-primary rounded-md px-6 py-2 text-sm font-medium'
      >
        Try Again
      </button>
      <button
        onClick={onBackToHome}
        className='glass-panel glass-hover-fill focus-ring rounded-md px-6 py-2 text-sm font-medium text-gray-700 transition-colors dark:text-gray-300'
      >
        Back to Home
      </button>
    </div>
  </div>
);
