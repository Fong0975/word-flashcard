import React from 'react';

import {
  AccuracyTone,
  getScoreCaptionColor,
  getScoreColor,
} from '../constants/quiz';

interface QuizScoreHeroProps {
  /** Score percentage (0-100). */
  percentage: number;
  /** Color tone of both elements; each quiz type has its own thresholds. */
  tone: AccuracyTone;
  /** Accessible name of the percentage, for when `caption` does not name it. */
  percentageLabel?: string;
  /** Short text shown under the percentage. */
  caption: string;
}

/**
 * Headline of a quiz result summary: a large percentage with a caption below it.
 */
export const QuizScoreHero: React.FC<QuizScoreHeroProps> = ({
  percentage,
  tone,
  percentageLabel,
  caption,
}) => (
  <div className='text-center'>
    <div
      aria-label={percentageLabel}
      className={`mb-4 text-6xl font-semibold tabular-nums ${getScoreColor(tone)}`}
    >
      {percentage}%
    </div>
    <div className={`font-semibold md:text-lg ${getScoreCaptionColor(tone)}`}>
      {caption}
    </div>
  </div>
);
