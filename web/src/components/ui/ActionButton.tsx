import React from 'react';

import { DropdownMenu, DropdownMenuItem } from './DropdownMenu';

interface ActionButtonProps {
  label: string;
  icon?: React.ReactNode;
  items: DropdownMenuItem[];
  disabled?: boolean;
  className?: string;
  /** Accessible name, for when the visible label lacks context. */
  ariaLabel?: string;
  /** Native tooltip shown when hovering the button. */
  title?: string;
  /** Trigger edge the menu lines up with. */
  menuAlign?: 'left' | 'right';
}

export const ActionButton: React.FC<ActionButtonProps> = ({
  label,
  icon,
  items,
  disabled = false,
  className = '',
  ariaLabel,
  title,
  menuAlign,
}) => {
  const buttonClass = `
    inline-flex items-center justify-center space-x-2 px-4 py-2 text-sm font-medium rounded-lg
    transition-colors duration-200
    ${
      disabled
        ? 'glass-panel text-gray-400 dark:text-gray-500 cursor-not-allowed opacity-60'
        : 'glass-interactive glass-border-subtle text-gray-700 dark:text-gray-200'
    }
    ${className}
  `;

  const triggerButton = (
    <button
      type='button'
      className={buttonClass}
      disabled={disabled}
      aria-label={ariaLabel}
      title={title}
    >
      <div className='flex items-center space-x-2'>
        {icon && <span>{icon}</span>}
        <span>{label}</span>
        {/* Dropdown chevron */}
        <svg
          className={`h-4 w-4 transition-transform duration-200 ${disabled ? 'text-gray-400 dark:text-gray-500' : 'text-gray-500 dark:text-gray-400'}`}
          fill='none'
          viewBox='0 0 24 24'
          strokeWidth='2'
          stroke='currentColor'
        >
          <path
            strokeLinecap='round'
            strokeLinejoin='round'
            d='M19 9l-7 7-7-7'
          />
        </svg>
      </div>
    </button>
  );

  return (
    <DropdownMenu
      trigger={triggerButton}
      items={items}
      disabled={disabled}
      align={menuAlign}
    />
  );
};
