import React from 'react';

import { StatusIcon } from '../../../../components/ui/icons/StatusIcon';

export const EmptyState: React.FC = () => {
  return (
    <div className='py-8 text-center'>
      <StatusIcon name='notes' className='mb-4' />
      <p className='text-gray-600 dark:text-gray-300'>
        No definitions available for this word yet.
      </p>
    </div>
  );
};
