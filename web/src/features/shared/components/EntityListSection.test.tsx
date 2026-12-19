import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { BaseEntity } from '../../../types/base';

import { EntityListSection } from './EntityListSection';

interface TestEntity extends BaseEntity {
  name: string;
}

const buildEntities = (count: number): TestEntity[] =>
  Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    name: `word-${i + 1}`,
  }));

const baseProps = {
  onPageChange: vi.fn(),
  onNext: vi.fn(),
  onPrevious: vi.fn(),
  onFirst: vi.fn(),
  onLast: vi.fn(),
  entityNamePlural: 'Words',
};

describe('EntityListSection', () => {
  it('renders a card for each entity with the sequence-adjusted index', () => {
    const renderCard = vi.fn((entity: TestEntity) => (
      <span>{entity.name}</span>
    ));
    render(
      <EntityListSection
        {...baseProps}
        entities={buildEntities(2)}
        renderCard={renderCard}
        currentPage={2}
        itemsPerPage={10}
        totalCount={12}
        loading={false}
        totalPages={2}
        hasNext={false}
        hasPrevious
      />,
    );

    expect(renderCard).toHaveBeenNthCalledWith(
      1,
      { id: 1, name: 'word-1' },
      11,
    );
    expect(renderCard).toHaveBeenNthCalledWith(
      2,
      { id: 2, name: 'word-2' },
      12,
    );
  });

  it('renders a group header only where the callback returns one', () => {
    const renderGroupHeader = vi.fn(
      (entity: TestEntity, previous: TestEntity | undefined) =>
        previous && previous.id === 1 ? null : <h3>Group of {entity.name}</h3>,
    );
    render(
      <EntityListSection
        {...baseProps}
        entities={buildEntities(3)}
        renderCard={entity => <span>{entity.name}</span>}
        renderGroupHeader={renderGroupHeader}
        currentPage={1}
        itemsPerPage={10}
        totalCount={3}
        loading={false}
        totalPages={1}
        hasNext={false}
        hasPrevious={false}
      />,
    );

    expect(
      screen.getAllByRole('heading').map(heading => heading.textContent),
    ).toEqual(['Group of word-1', 'Group of word-3']);
    const [firstHeader, secondHeader] = screen
      .getAllByRole('heading')
      .map(heading => heading.parentElement);
    expect(firstHeader).not.toHaveClass('pt-2');
    expect(secondHeader).toHaveClass('pt-2');
    expect(renderGroupHeader).toHaveBeenNthCalledWith(
      1,
      { id: 1, name: 'word-1' },
      undefined,
    );
    expect(renderGroupHeader).toHaveBeenNthCalledWith(
      2,
      { id: 2, name: 'word-2' },
      { id: 1, name: 'word-1' },
    );
  });

  it.each([
    { name: 'a card', withHeader: false },
    { name: 'a group header', withHeader: true },
  ])('keeps the first item, $name, below the toolbar row', ({ withHeader }) => {
    render(
      <EntityListSection
        {...baseProps}
        entities={buildEntities(2)}
        renderCard={entity => <span>{entity.name}</span>}
        renderGroupHeader={withHeader ? () => <h3>Group</h3> : undefined}
        currentPage={1}
        itemsPerPage={10}
        totalCount={2}
        loading={false}
        totalPages={1}
        hasNext={false}
        hasPrevious={false}
      />,
    );

    const list = screen.getByText('word-1').closest('.space-y-3');
    expect(list).toHaveClass('pt-3');
  });

  it('shows the total count as plain text when there is no click handler', () => {
    render(
      <EntityListSection
        {...baseProps}
        entities={buildEntities(1)}
        renderCard={() => <span>card</span>}
        currentPage={1}
        itemsPerPage={10}
        totalCount={1}
        loading={false}
        totalPages={1}
        hasNext={false}
        hasPrevious={false}
      />,
    );

    expect(screen.getByText('1 words total')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows the total count as a button when onTotalCountClick is provided', async () => {
    const user = userEvent.setup();
    const onTotalCountClick = vi.fn();
    render(
      <EntityListSection
        {...baseProps}
        entities={buildEntities(1)}
        renderCard={() => <span>card</span>}
        currentPage={1}
        itemsPerPage={10}
        totalCount={1}
        loading={false}
        totalPages={1}
        hasNext={false}
        hasPrevious={false}
        onTotalCountClick={onTotalCountClick}
      />,
    );

    await user.click(screen.getByRole('button', { name: '1 words total' }));
    expect(onTotalCountClick).toHaveBeenCalledTimes(1);
  });

  it('shows the toolbar content above the first card', () => {
    render(
      <EntityListSection
        {...baseProps}
        entities={buildEntities(1)}
        renderCard={() => <span>card</span>}
        toolbarContent={<span>Toolbar content</span>}
        currentPage={1}
        itemsPerPage={10}
        totalCount={1}
        loading={false}
        totalPages={1}
        hasNext={false}
        hasPrevious={false}
      />,
    );

    expect(
      screen
        .getByText('Toolbar content')
        .compareDocumentPosition(screen.getByText('card')),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('shows a loading indicator while loading', () => {
    render(
      <EntityListSection
        {...baseProps}
        entities={buildEntities(1)}
        renderCard={() => <span>card</span>}
        currentPage={1}
        itemsPerPage={10}
        totalCount={1}
        loading
        totalPages={1}
        hasNext={false}
        hasPrevious={false}
      />,
    );

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('does not render pagination when there is only one page', () => {
    render(
      <EntityListSection
        {...baseProps}
        entities={buildEntities(1)}
        renderCard={() => <span>card</span>}
        currentPage={1}
        itemsPerPage={10}
        totalCount={1}
        loading={false}
        totalPages={1}
        hasNext={false}
        hasPrevious={false}
      />,
    );

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('renders pagination and forwards page changes when there is more than one page', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <EntityListSection
        {...baseProps}
        entities={buildEntities(1)}
        renderCard={() => <span>card</span>}
        currentPage={1}
        itemsPerPage={1}
        totalCount={2}
        loading={false}
        totalPages={2}
        hasNext
        hasPrevious={false}
        onPageChange={onPageChange}
      />,
    );

    await user.click(screen.getByRole('button', { name: '2' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });
});
