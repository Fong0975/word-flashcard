import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

import { CollapsibleSection } from '../../../../components/ui/CollapsibleSection';
import {
  CHART_TEXT_CLASSNAME,
  GLASS_BAR_STROKE,
  GLASS_BAR_STROKE_WIDTH,
  GLASS_FILL_OPACITY,
  GLASS_TOOLTIP_STYLE,
  glassLegendFormatter,
} from '../../../../components/ui/charts/chartGlassStyles';
import { LoadingSpinner } from '../../../../components/ui/LoadingSpinner';
import { SegmentedToggle } from '../../../../components/ui/SegmentedToggle';
import { apiService } from '../../../../lib/api';
import { Question, QuestionAnswerLogEntry } from '../../../../types/api';
import { useAsyncOnOpen } from '../../../shared/hooks/useAsyncOnOpen';
import { formatDateTimeParts } from '../../../../utils/dateFormat';

import {
  ANSWER_RESULT_COLORS,
  QuestionResultTrendChart,
} from './QuestionResultTrendChart';

interface QuestionHistorySectionProps {
  question: Question;
}

const CLOCK_ICON_PATH = 'M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z';

type ActiveChart = 'options' | 'trend';

const CHARTS: readonly { value: ActiveChart; label: string }[] = [
  { value: 'options', label: 'Options' },
  { value: 'trend', label: 'Trend' },
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
type OptionLetter = (typeof OPTION_LETTERS)[number];

/** Returns the option letters that actually have content on this question. */
const getAvailableOptions = (question: Question): OptionLetter[] => {
  return OPTION_LETTERS.filter(opt => {
    switch (opt) {
      case 'A':
        return Boolean(question.option_a);
      case 'B':
        return Boolean(question.option_b);
      case 'C':
        return Boolean(question.option_c);
      case 'D':
        return Boolean(question.option_d);
      default:
        return false;
    }
  });
};

/** Returns the text of the given option, or an empty string when the question has none. */
const getOptionText = (question: Question, option: string): string => {
  switch (option) {
    case 'A':
      return question.option_a ?? '';
    case 'B':
      return question.option_b ?? '';
    case 'C':
      return question.option_c ?? '';
    case 'D':
      return question.option_d ?? '';
    default:
      return '';
  }
};

/** Formats an option as `(A) text`, or just `(A)` when the option has no text. */
const formatOptionLabel = (question: Question, option: string): string => {
  const text = getOptionText(question, option);
  return text ? `(${option}) ${text}` : `(${option})`;
};

const MAX_TICK_TEXT_LENGTH = 12;

const truncateText = (text: string, maxLength: number): string =>
  text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;

interface OptionTickProps {
  x?: number;
  y?: number;
  payload?: { value: string };
  optionTexts: Readonly<Record<string, string>>;
}

/** X-axis tick showing the option letter with a truncated option text beneath it. */
const OptionTick: React.FC<OptionTickProps> = ({
  x = 0,
  y = 0,
  payload,
  optionTexts,
}) => {
  const letter = payload?.value ?? '';
  const text = truncateText(optionTexts[letter] ?? '', MAX_TICK_TEXT_LENGTH);
  return (
    <text x={x} y={y} textAnchor='middle' fill='currentColor' fontSize={11}>
      <tspan x={x} dy='0.9em' fontWeight={600}>
        {letter}
      </tspan>
      {text && (
        <tspan x={x} dy='1.3em'>
          {text}
        </tspan>
      )}
    </text>
  );
};

interface OptionCount {
  option: string;
  correct: number;
  incorrect: number;
}

const buildOptionCounts = (
  options: readonly OptionLetter[],
  entries: readonly QuestionAnswerLogEntry[],
): OptionCount[] => {
  return options.map(option => ({
    option,
    correct: entries.filter(e => e.selected_option === option && e.is_correct)
      .length,
    incorrect: entries.filter(
      e => e.selected_option === option && !e.is_correct,
    ).length,
  }));
};

export const QuestionHistorySection: React.FC<QuestionHistorySectionProps> = ({
  question,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeChart, setActiveChart] = useState<ActiveChart>('options');

  const {
    data: entries,
    loading,
    error,
  } = useAsyncOnOpen<QuestionAnswerLogEntry[]>({
    isOpen,
    fetcher: () => apiService.getQuestionLogs(question.id, 15),
    errorMessage: 'Failed to load practice history.',
  });

  const options = getAvailableOptions(question);
  const optionCounts = entries ? buildOptionCounts(options, entries) : [];
  const optionTexts = Object.fromEntries(
    options.map(opt => [opt, getOptionText(question, opt)]),
  );

  return (
    <CollapsibleSection
      title='Recent Practice History'
      isOpen={isOpen}
      onToggle={() => setIsOpen(open => !open)}
      iconPath={CLOCK_ICON_PATH}
    >
      {loading && <LoadingSpinner message='Loading history...' />}

      {error && (
        <div className='text-error py-4 text-center text-sm'>{error}</div>
      )}

      {!loading && !error && entries && entries.length === 0 && (
        <p className='py-4 text-center text-sm text-gray-500 dark:text-gray-400'>
          No practice history yet.
        </p>
      )}

      {!loading && !error && entries && entries.length > 0 && (
        <>
          <SegmentedToggle
            options={CHARTS}
            value={activeChart}
            onChange={setActiveChart}
            className='mb-4'
          />

          {activeChart === 'trend' && (
            <QuestionResultTrendChart entries={entries} />
          )}

          {activeChart === 'options' && (
            <ResponsiveContainer
              width='100%'
              height={230}
              className={CHART_TEXT_CLASSNAME}
            >
              <BarChart
                data={optionCounts}
                margin={{ top: 5, right: 30, left: 0, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray='3 3'
                  stroke='currentColor'
                  className='opacity-10'
                />
                <XAxis
                  dataKey='option'
                  height={50}
                  interval={0}
                  tick={<OptionTick optionTexts={optionTexts} />}
                />
                <YAxis
                  width={30}
                  tick={{ fontSize: 11, fill: 'currentColor' }}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={GLASS_TOOLTIP_STYLE}
                  labelFormatter={label =>
                    formatOptionLabel(question, String(label))
                  }
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px' }}
                  formatter={glassLegendFormatter}
                />
                <Bar
                  dataKey='correct'
                  stackId='a'
                  fill={ANSWER_RESULT_COLORS.correct}
                  fillOpacity={GLASS_FILL_OPACITY}
                  stroke={GLASS_BAR_STROKE}
                  strokeWidth={GLASS_BAR_STROKE_WIDTH}
                  name='Correct'
                />
                <Bar
                  dataKey='incorrect'
                  stackId='a'
                  fill={ANSWER_RESULT_COLORS.incorrect}
                  fillOpacity={GLASS_FILL_OPACITY}
                  stroke={GLASS_BAR_STROKE}
                  strokeWidth={GLASS_BAR_STROKE_WIDTH}
                  name='Incorrect'
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}

          {/* Rows share the list's columns (subgrid) so the option column
              lines up across rows regardless of each row's badge width. */}
          <ul className='mt-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2'>
            {entries.map(entry => {
              const { date, time } = formatDateTimeParts(entry.created_at);
              return (
                <li
                  key={entry.id}
                  className='col-span-full grid grid-cols-subgrid items-center text-sm'
                >
                  <span className='flex flex-col text-gray-500 dark:text-gray-400'>
                    <span>{date}</span>
                    <span className='text-xs'>{time}</span>
                  </span>
                  <span className='font-medium break-words text-gray-700 dark:text-gray-300'>
                    {formatOptionLabel(question, entry.selected_option)}
                  </span>
                  <span
                    className={`justify-self-end rounded-full px-2 py-0.5 text-xs font-semibold ${
                      entry.is_correct
                        ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                        : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
                    }`}
                  >
                    {entry.is_correct ? 'Correct' : 'Incorrect'}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </CollapsibleSection>
  );
};
