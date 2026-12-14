import React from 'react';

import { SymbolButton } from '../../../types/components';

import { PronunciationMenu } from './PronunciationMenu';
import { SymbolsMenu } from './SymbolsMenu';

export type MarkdownFormatAction =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'quote'
  | 'code'
  | 'link'
  | 'bulletList'
  | 'numberedList'
  | 'sayUs'
  | 'sayUk';

interface MarkdownToolbarProps {
  onFormat: (action: MarkdownFormatAction) => void;
  disabled?: boolean;
  isPreview: boolean;
  onTogglePreview: (isPreview: boolean) => void;
  symbolButtons?: SymbolButton[];
  onOpenSymbolMenu?: () => void;
  onInsertSymbol?: (value: string) => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
}

const toolbarButtonClassName = (isDisabled: boolean): string =>
  `flex h-7 w-7 shrink-0 items-center justify-center rounded-sm transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500 ${
    isDisabled
      ? 'cursor-not-allowed text-gray-300 dark:text-gray-600'
      : 'text-gray-600 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-600'
  }`;

const ToolbarDivider: React.FC = () => (
  <div
    aria-hidden='true'
    data-testid='toolbar-divider'
    className='h-5 w-px shrink-0 bg-gray-300 dark:bg-gray-600'
  />
);

const UndoIcon: React.FC = () => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
    strokeLinecap='round'
    strokeLinejoin='round'
    className='h-4 w-4'
  >
    <path d='M9 14 4 9l5-5' />
    <path d='M4 9h10.5a5.5 5.5 0 0 1 0 11H11' />
  </svg>
);

const RedoIcon: React.FC = () => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
    strokeLinecap='round'
    strokeLinejoin='round'
    className='h-4 w-4'
  >
    <path d='m15 14 5-5-5-5' />
    <path d='M20 9H9.5a5.5 5.5 0 0 0 0 11H13' />
  </svg>
);

const SymbolsIcon: React.FC = () => (
  <span className='text-sm leading-none'>&Omega;</span>
);

const LinkIcon: React.FC = () => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
    strokeLinecap='round'
    strokeLinejoin='round'
    className='h-4 w-4'
  >
    <path d='M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71' />
    <path d='M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71' />
  </svg>
);

const QuoteIcon: React.FC = () => (
  <svg viewBox='0 0 24 24' fill='currentColor' className='h-4 w-4'>
    <path d='M6 17h3l2-4V7H5v6h3zm8 0h3l2-4V7h-6v6h3z' />
  </svg>
);

const CodeIcon: React.FC = () => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
    strokeLinecap='round'
    strokeLinejoin='round'
    className='h-4 w-4'
  >
    <path d='m18 16 4-4-4-4' />
    <path d='m6 8-4 4 4 4' />
    <path d='m14.5 4-5 16' />
  </svg>
);

const BulletListIcon: React.FC = () => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
    strokeLinecap='round'
    className='h-4 w-4'
  >
    <circle cx='4' cy='6' r='1' fill='currentColor' stroke='none' />
    <circle cx='4' cy='12' r='1' fill='currentColor' stroke='none' />
    <circle cx='4' cy='18' r='1' fill='currentColor' stroke='none' />
    <line x1='9' y1='6' x2='21' y2='6' />
    <line x1='9' y1='12' x2='21' y2='12' />
    <line x1='9' y1='18' x2='21' y2='18' />
  </svg>
);

const NumberedListIcon: React.FC = () => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
    strokeLinecap='round'
    className='h-4 w-4'
  >
    <line x1='9' y1='6' x2='21' y2='6' />
    <line x1='9' y1='12' x2='21' y2='12' />
    <line x1='9' y1='18' x2='21' y2='18' />
    <text x='2' y='8' fontSize='6' stroke='none' fill='currentColor'>
      1
    </text>
    <text x='2' y='14' fontSize='6' stroke='none' fill='currentColor'>
      2
    </text>
    <text x='2' y='20' fontSize='6' stroke='none' fill='currentColor'>
      3
    </text>
  </svg>
);

const FORMAT_BUTTONS: {
  action: MarkdownFormatAction;
  label: string;
  icon: React.ReactNode;
}[] = [
  { action: 'bold', label: 'Bold', icon: <span className='font-bold'>B</span> },
  {
    action: 'italic',
    label: 'Italic',
    icon: <span className='italic'>I</span>,
  },
  {
    action: 'underline',
    label: 'Underline',
    icon: <span className='underline'>U</span>,
  },
  { action: 'quote', label: 'Quote', icon: <QuoteIcon /> },
  { action: 'code', label: 'Code', icon: <CodeIcon /> },
  { action: 'link', label: 'Link', icon: <LinkIcon /> },
  { action: 'bulletList', label: 'Bullet List', icon: <BulletListIcon /> },
  {
    action: 'numberedList',
    label: 'Numbered List',
    icon: <NumberedListIcon />,
  },
];

export const MarkdownToolbar: React.FC<MarkdownToolbarProps> = ({
  onFormat,
  disabled = false,
  isPreview,
  onTogglePreview,
  symbolButtons = [],
  onOpenSymbolMenu,
  onInsertSymbol,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
}) => {
  const formatButtonsDisabled = disabled || isPreview;

  const historyButtons = [
    {
      label: 'Undo',
      icon: <UndoIcon />,
      isDisabled: formatButtonsDisabled || !canUndo,
      onClick: onUndo,
    },
    {
      label: 'Redo',
      icon: <RedoIcon />,
      isDisabled: formatButtonsDisabled || !canRedo,
      onClick: onRedo,
    },
  ];

  return (
    // `relative` anchors the detached Symbols menu here, outside the scroll
    // area below, so that area's overflow does not clip the open menu.
    <div className='relative flex items-center justify-between gap-2 border-b border-white/40 px-2 py-1 dark:border-white/10'>
      <div className='flex min-w-0 items-center gap-0.5 overflow-x-auto'>
        {historyButtons.map(({ label, icon, isDisabled, onClick }) => (
          <button
            key={label}
            type='button'
            disabled={isDisabled}
            onClick={onClick}
            title={label}
            aria-label={label}
            className={toolbarButtonClassName(isDisabled)}
          >
            {icon}
          </button>
        ))}
        <ToolbarDivider />
        {FORMAT_BUTTONS.map(({ action, label, icon }) => (
          <React.Fragment key={action}>
            <button
              type='button'
              disabled={formatButtonsDisabled}
              onClick={() => onFormat(action)}
              title={label}
              aria-label={label}
              className={toolbarButtonClassName(formatButtonsDisabled)}
            >
              {icon}
            </button>
            {action === 'link' && (
              <PronunciationMenu
                disabled={formatButtonsDisabled}
                buttonClassName={toolbarButtonClassName(formatButtonsDisabled)}
                onSelect={accent =>
                  onFormat(accent === 'us' ? 'sayUs' : 'sayUk')
                }
              />
            )}
          </React.Fragment>
        ))}

        {symbolButtons.length > 0 && (
          <>
            <ToolbarDivider />
            <SymbolsMenu
              disabled={formatButtonsDisabled}
              items={symbolButtons}
              onInsert={value => onInsertSymbol?.(value)}
              trigger={
                <button
                  type='button'
                  disabled={formatButtonsDisabled}
                  onClick={onOpenSymbolMenu}
                  title='Symbols'
                  aria-label='Symbols'
                  className={toolbarButtonClassName(formatButtonsDisabled)}
                >
                  <SymbolsIcon />
                </button>
              }
            />
          </>
        )}
      </div>

      <div className='glass-panel flex shrink-0 overflow-hidden rounded-sm text-xs'>
        <button
          type='button'
          onClick={() => onTogglePreview(false)}
          className={`px-3 py-1 transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500 ${
            !isPreview
              ? 'glass-button-primary'
              : 'glass-interactive text-gray-600 dark:text-gray-300'
          }`}
        >
          Edit
        </button>
        <button
          type='button'
          onClick={() => onTogglePreview(true)}
          className={`segmented-divider px-3 py-1 transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-500 ${
            isPreview
              ? 'glass-button-primary'
              : 'glass-interactive text-gray-600 dark:text-gray-300'
          }`}
        >
          Preview
        </button>
      </div>
    </div>
  );
};
