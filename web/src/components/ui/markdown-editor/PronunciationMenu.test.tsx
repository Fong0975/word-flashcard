import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { PronunciationMenu } from './PronunciationMenu';

describe('PronunciationMenu', () => {
  it.each([
    {
      name: 'reports the US accent',
      disabled: false,
      item: 'US',
      selected: 'us',
    },
    {
      name: 'reports the UK accent',
      disabled: false,
      item: 'UK',
      selected: 'uk',
    },
    {
      name: 'stays closed while disabled',
      disabled: true,
      item: 'US',
      selected: null,
    },
  ])('$name', async ({ disabled, item, selected }) => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <PronunciationMenu
        disabled={disabled}
        buttonClassName=''
        onSelect={onSelect}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Pronunciation' }));
    const option = screen.queryByRole('menuitem', { name: item });

    if (selected === null) {
      expect(option).not.toBeInTheDocument();
      expect(onSelect).not.toHaveBeenCalled();
      return;
    }
    await user.click(option!);
    expect(onSelect).toHaveBeenCalledWith(selected);
  });
});
