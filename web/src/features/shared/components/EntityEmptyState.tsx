import React from 'react';

import { EmptyState } from '../../../components/ui/EmptyState';

interface EntityEmptyStateProps {
  /** Singular entity name, e.g. `word`; letter case is ignored. */
  entityName: string;
  /** Plural entity name, e.g. `words`; letter case is ignored. */
  entityNamePlural: string;
  searchTerm: string;
  hasActiveFilters?: boolean;
}

/**
 * Empty state of an entity list. It tells apart a collection without any data
 * from a search or quick filter that matched nothing; the search term takes
 * precedence over the quick filters.
 */
export const EntityEmptyState: React.FC<EntityEmptyStateProps> = ({
  entityName,
  entityNamePlural,
  searchTerm,
  hasActiveFilters = false,
}) => {
  const singular = entityName.toLowerCase();
  const plural = entityNamePlural.toLowerCase();

  if (!searchTerm && !hasActiveFilters) {
    return (
      <EmptyState
        icon='add'
        title={`No ${plural} yet`}
        description={`Click "Add" to create your first ${singular} card.`}
      />
    );
  }

  return (
    <EmptyState
      icon='search'
      title={`No ${plural} found`}
      description={
        searchTerm
          ? `No ${plural} match "${searchTerm}".`
          : `No ${plural} match the selected filters.`
      }
    />
  );
};
