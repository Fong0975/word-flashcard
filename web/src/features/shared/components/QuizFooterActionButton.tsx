import React from 'react';

/** A quiz's primary action, reported to the page that renders its footer. */
export interface NextActionProps {
  onClick: () => void;
  label: string;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}

/**
 * Renders a quiz's primary action in the fixed page footer, showing a spinner
 * and blocking clicks while the action is loading.
 */
export const QuizFooterActionButton: React.FC<NextActionProps> = ({
  onClick,
  label,
  disabled,
  loading,
  className,
}) => (
  <button
    onClick={onClick}
    disabled={disabled || loading}
    className={className}
  >
    {loading ? (
      <div className='flex items-center justify-center'>
        <div
          aria-hidden='true'
          data-testid='footer-action-spinner'
          className='mr-2 h-4 w-4 animate-spin rounded-full border-b-2 border-white'
        ></div>
        {label}
      </div>
    ) : (
      label
    )}
  </button>
);
