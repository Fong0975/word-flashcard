import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { SortMenu } from './SortMenu';

const OPTIONS = [
  { label: 'Default', value: '' },
  { label: 'Practice count', value: 'count_practise' },
];

describe('SortMenu', () => {
  it.each([
    { name: 'the default value', value: '', label: 'Default' },
    {
      name: 'a selected value',
      value: 'count_practise',
      label: 'Practice count',
    },
    { name: 'an unknown value', value: 'unknown', label: 'Default' },
  ])('labels the trigger for $name', ({ value, label }) => {
    render(<SortMenu options={OPTIONS} value={value} onChange={vi.fn()} />);

    expect(
      screen.getByRole('button', { name: `Sort: ${label}` }),
    ).toBeInTheDocument();
  });

  it('reports the picked option value', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<SortMenu options={OPTIONS} value='' onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: 'Sort: Default' }));
    await user.click(screen.getByRole('menuitem', { name: 'Practice count' }));

    expect(onChange).toHaveBeenCalledWith('count_practise');
  });
});
