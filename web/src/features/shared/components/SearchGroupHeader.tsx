import React from 'react';

interface SearchGroupHeaderProps {
  label: string;
}

/** Small heading that introduces a group of search results. */
export const SearchGroupHeader: React.FC<SearchGroupHeaderProps> = ({
  label,
}) => <h3 className='text-supporting mb-2 text-xs font-medium'>{label}</h3>;
