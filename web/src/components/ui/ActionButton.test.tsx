import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { DropdownMenuItem } from './DropdownMenu';
import { ActionButton } from './ActionButton';

const buildItems = (onClick: () => void = vi.fn()): DropdownMenuItem[] => [
  { id: 'edit', label: 'Edit', onClick },
];

describe('ActionButton', () => {
  it('renders the trigger label', () => {
    render(<ActionButton label='Actions' items={buildItems()} />);
    expect(
      screen.getByRole('button', { name: /actions/i }),
    ).toBeInTheDocument();
  });

  it('uses ariaLabel as the accessible name', () => {
    render(
      <ActionButton
        label='Default'
        ariaLabel='Sort: Default'
        items={buildItems()}
      />,
    );
    expect(
      screen.getByRole('button', { name: 'Sort: Default' }),
    ).toBeInTheDocument();
  });

  it.each([
    { name: 'sets', title: 'Hover text', expected: 'Hover text' },
    { name: 'omits', title: undefined, expected: null },
  ])('$name the native tooltip from title', ({ title, expected }) => {
    render(<ActionButton label='Actions' title={title} items={buildItems()} />);

    const button = screen.getByRole('button', { name: /actions/i });
    if (expected === null) {
      expect(button).not.toHaveAttribute('title');
    } else {
      expect(button).toHaveAttribute('title', expected);
    }
  });

  it('opens the dropdown and invokes the item handler on click', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<ActionButton label='Actions' items={buildItems(onClick)} />);

    await user.click(screen.getByRole('button', { name: /actions/i }));
    await user.click(screen.getByRole('menuitem', { name: 'Edit' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not open the dropdown when disabled', async () => {
    const user = userEvent.setup();
    render(<ActionButton label='Actions' items={buildItems()} disabled />);

    const trigger = screen.getByRole('button', { name: /actions/i });
    await user.click(trigger);

    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument();
    expect(trigger).toBeDisabled();
    expect(trigger).toHaveClass('glass-panel', 'cursor-not-allowed');
    expect(trigger).not.toHaveClass('glass-interactive');
  });
});
