import React from 'react';

import {
  StatusIcon,
  StatusIconTone,
} from '../../../components/ui/icons/StatusIcon';
import { AccuracyTone } from '../constants/quiz';

interface QuizResultHeaderProps {
  /** Color of the check mark; matches the tone of the score below it. */
  tone: AccuracyTone;
  /** Short feedback shown under the title. */
  message: string;
}

const ICON_TONES: Record<AccuracyTone, StatusIconTone> = {
  green: 'success',
  yellow: 'warning',
  red: 'error',
};

/**
 * Heading of a quiz result page: a check mark, the title and a feedback line.
 */
export const QuizResultHeader: React.FC<QuizResultHeaderProps> = ({
  tone,
  message,
}) => (
  <div className='mb-8 text-center'>
    <StatusIcon name='success' tone={ICON_TONES[tone]} className='mb-4' plain />
    <h1 className='mb-2 text-xl font-semibold text-gray-900 lg:text-3xl dark:text-white'>
      Quiz Complete
    </h1>
    <p className='text-gray-600 lg:text-lg dark:text-gray-300'>{message}</p>
  </div>
);
