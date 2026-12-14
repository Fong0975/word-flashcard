import React from 'react';

import { IconName } from './icons/iconPaths';
import { StatusIcon } from './icons/StatusIcon';

interface EmptyStateProps {
  icon?: IconName;
  title?: string;
  description?: string;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'empty',
  title = 'No data found',
  description = 'It looks like there are no items in your collection yet. Try adding some items or check your connection.',
  className = '',
}) => (
  <div className={`py-12 text-center ${className}`}>
    <StatusIcon name={icon} className='mb-4' plain />
    <h3 className='mb-2 text-xl font-semibold text-gray-900 dark:text-white'>
      {title}
    </h3>
    <p className='mx-auto mb-6 max-w-md text-gray-600 dark:text-gray-300'>
      {description}
    </p>
  </div>
);
