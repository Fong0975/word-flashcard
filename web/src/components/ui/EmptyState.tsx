import React from 'react';

import { IconName } from './icons/iconPaths';
import { StatusIcon } from './icons/StatusIcon';

interface EmptyStateProps {
  onRefresh: () => void;
  icon?: IconName;
  title?: string;
  description?: string;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  // Part of the public prop contract (all call sites pass it) but not yet
  // wired to a UI affordance here.
  onRefresh: _onRefresh,
  icon = 'empty',
  title = 'No data found',
  description = 'It looks like there are no items in your collection yet. Try adding some items or check your connection.',
  className = '',
}) => (
  <div className={`py-12 text-center ${className}`}>
    <StatusIcon name={icon} className='mb-4' />
    <h3 className='mb-2 text-xl font-semibold text-gray-900 dark:text-white'>
      {title}
    </h3>
    <p className='mx-auto mb-6 max-w-md text-gray-600 dark:text-gray-300'>
      {description}
    </p>
  </div>
);
