import React from 'react';

import { TAB_LABELS, TabName } from '../../hooks/useTab';
import { ICON_PATHS } from '../ui/icons/iconPaths';

interface TabNavigationProps {
  currentTab: TabName;
  onTabChange: (tab: TabName) => void;
}

export const TabNavigation: React.FC<TabNavigationProps> = ({
  currentTab,
  onTabChange,
}) => {
  // `iconPath` is a 24x24 outline path drawn with `currentColor`, so the icon
  // follows the tab's active / hover text color in both themes.
  const tabs = [
    {
      id: 'words' as TabName,
      label: TAB_LABELS.words,
      iconPath: ICON_PATHS.words,
    },
    {
      id: 'questions' as TabName,
      label: TAB_LABELS.questions,
      iconPath: ICON_PATHS.questions,
    },
    {
      id: 'notes' as TabName,
      label: TAB_LABELS.notes,
      iconPath: ICON_PATHS.notes,
    },
  ];

  const getTabClasses = (tabId: TabName) => {
    const baseClasses =
      'focus:outline-hidden focus-visible:bg-primary-500/10 dark:focus-visible:bg-primary-400/20 flex-1 py-4 px-2 sm:px-6 text-sm font-medium text-center border-b-2 transition-colors duration-200';

    if (currentTab === tabId) {
      return `${baseClasses} border-primary-500 text-primary-600 dark:text-primary-400`;
    }

    return `${baseClasses} border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600 focus-visible:text-gray-700 dark:focus-visible:text-gray-300 focus-visible:border-gray-300 dark:focus-visible:border-gray-600`;
  };

  return (
    <div className='border-b border-gray-200 dark:border-gray-700'>
      <nav className='flex space-x-0' aria-label='Tabs'>
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={getTabClasses(tab.id)}
            onClick={() => onTabChange(tab.id)}
            aria-selected={currentTab === tab.id}
            role='tab'
          >
            <span className='flex items-center justify-center space-x-2'>
              <svg
                className='hidden h-4 w-4 shrink-0 sm:block'
                fill='none'
                viewBox='0 0 24 24'
                strokeWidth='1.5'
                stroke='currentColor'
                aria-hidden='true'
              >
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  d={tab.iconPath}
                />
              </svg>
              <span>{tab.label}</span>
            </span>
          </button>
        ))}
      </nav>
    </div>
  );
};
