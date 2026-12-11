import React from 'react';

import { Header } from './Header';
import { PageBackground } from './PageBackground';

interface DetailPageLayoutProps {
  onBack: () => void;
  header?: React.ReactNode;
  body: React.ReactNode;
  footer?: React.ReactNode;
  /** Extra classes for the content card, e.g. a `.glass-glow` tone. */
  cardClassName?: string;
  /**
   * Tightens the card's vertical padding around the body and footer, leaving
   * the body more height.
   */
  compact?: boolean;
}

/** Vertical padding of the card for each density. */
const CARD_SPACING = {
  regular: {
    top: 'pt-3 lg:pt-6',
    aboveFooter: 'pb-2 lg:pb-4',
    footer: 'py-3 lg:py-6',
  },
  compact: {
    top: 'pt-2 lg:pt-3',
    aboveFooter: 'pb-1 lg:pb-2',
    footer: 'py-2 lg:py-3',
  },
} as const;

const hasContent = (value: React.ReactNode): boolean =>
  value !== null && value !== undefined;

export const DetailPageLayout: React.FC<DetailPageLayoutProps> = ({
  onBack,
  header,
  body,
  footer,
  cardClassName,
  compact = false,
}) => {
  const spacing = CARD_SPACING[compact ? 'compact' : 'regular'];

  return (
    <div className='flex h-screen flex-col overflow-hidden pt-[env(safe-area-inset-top)] pb-[max(1rem,env(safe-area-inset-bottom))] transition-colors duration-300 sm:pb-0'>
      <PageBackground />
      <Header />
      <main className='flex flex-1 flex-col overflow-hidden'>
        <div className='mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col px-4 py-4 sm:px-3 lg:px-10'>
          <button
            type='button'
            onClick={onBack}
            className='glass-interactive mb-3 flex shrink-0 items-center space-x-2 self-start rounded-lg p-2 text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
            aria-label='Go back'
          >
            <svg
              className='h-5 w-5'
              fill='none'
              viewBox='0 0 24 24'
              strokeWidth='2'
              stroke='currentColor'
            >
              <path
                strokeLinecap='round'
                strokeLinejoin='round'
                d='M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18'
              />
            </svg>
            <span className='text-sm font-medium'>Back</span>
          </button>

          {/* Content card */}
          <div
            data-testid='detail-page-card'
            className={`glass-panel flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl${
              cardClassName ? ` ${cardClassName}` : ''
            }`}
          >
            {hasContent(header) && (
              <div className='shrink-0 px-3 pt-3 lg:px-6 lg:pt-6'>{header}</div>
            )}
            <div
              className={`flex min-h-0 flex-1 flex-col overflow-y-auto px-3 lg:px-6 ${
                hasContent(header) ? 'pt-2 lg:pt-4' : spacing.top
              } ${hasContent(footer) ? spacing.aboveFooter : 'pb-3 lg:pb-6'}`}
            >
              {body}
            </div>
            {hasContent(footer) && (
              <div className={`shrink-0 px-3 lg:px-6 ${spacing.footer}`}>
                {footer}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
