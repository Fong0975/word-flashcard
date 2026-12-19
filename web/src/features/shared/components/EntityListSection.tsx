import { ReactNode } from 'react';

import { Pagination } from '../../../components/ui/Pagination';
import { BaseEntity } from '../../../types';

import { TotalCountLabel } from './TotalCountLabel';

interface EntityListSectionProps<T extends BaseEntity> {
  entities: readonly T[];
  renderCard: (entity: T, index: number) => ReactNode;
  /**
   * Heading shown above an entity, e.g. where a new group of results starts.
   * Receives the entity before it on the page (undefined for the first one).
   * The list's own `pt-3` keeps the first item, header or card, at the same
   * distance from the toolbar row; between groups `pt-2` on top of the list's
   * `space-y-3` gives the same 1.25rem.
   */
  renderGroupHeader?: (entity: T, previous: T | undefined) => ReactNode;
  /** Controls shown above the first card, opposite the total count. */
  toolbarContent?: ReactNode;
  currentPage: number;
  itemsPerPage: number;
  totalCount: number;
  onTotalCountClick?: () => void;
  entityNamePlural: string;
  loading: boolean;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
  onPageChange: (page: number) => void;
  onNext: () => void;
  onPrevious: () => void;
  onFirst: () => void;
  onLast: () => void;
}

export const EntityListSection = <T extends BaseEntity>({
  entities,
  renderCard,
  renderGroupHeader,
  toolbarContent,
  currentPage,
  itemsPerPage,
  totalCount,
  onTotalCountClick,
  entityNamePlural,
  loading,
  totalPages,
  hasNext,
  hasPrevious,
  onPageChange,
  onNext,
  onPrevious,
  onFirst,
  onLast,
}: EntityListSectionProps<T>) => (
  <div>
    <div className='flex items-end justify-between gap-3'>
      {toolbarContent && <div className='mb-2'>{toolbarContent}</div>}
      <div className='ml-auto'>
        <TotalCountLabel
          totalCount={totalCount}
          entityLabel={entityNamePlural.toLowerCase()}
          onClick={onTotalCountClick}
        />
      </div>
    </div>
    <div className='space-y-3 pt-3'>
      {entities.map((entity, index) => {
        const groupHeader = renderGroupHeader?.(entity, entities[index - 1]);
        return (
          <div key={entity.id}>
            {groupHeader && (
              <div className={index > 0 ? 'pt-2' : undefined}>
                {groupHeader}
              </div>
            )}
            {renderCard(entity, (currentPage - 1) * itemsPerPage + index + 1)}
          </div>
        );
      })}
    </div>

    {loading && (
      <div className='flex items-center justify-center rounded-xl bg-white/80 py-4 dark:bg-gray-900/80'>
        <div className='h-6 w-6 animate-spin rounded-full border-b-2 border-primary-500'></div>
        <span className='ml-2 text-sm text-gray-600 dark:text-gray-400'>
          Loading...
        </span>
      </div>
    )}

    {/* Pagination */}
    {totalPages > 1 && (
      <div className='mt-8 flex justify-center'>
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          hasNext={hasNext}
          hasPrevious={hasPrevious}
          onPageChange={onPageChange}
          onNext={onNext}
          onPrevious={onPrevious}
          onFirst={onFirst}
          onLast={onLast}
        />
      </div>
    )}
  </div>
);
