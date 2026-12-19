import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { SearchScopeToggle } from './SearchScopeToggle';

describe('SearchScopeToggle', () => {
  it.each([
    { value: 'all', label: 'All fields', next: 'word' },
    { value: 'word', label: 'Word only', next: 'all' },
  ] as const)(
    'shows $label and switches to $next on click',
    async ({ value, label, next }) => {
      const onChange = vi.fn();
      render(<SearchScopeToggle value={value} onChange={onChange} />);

      const button = screen.getByRole('button', {
        name: `Search scope: ${label}`,
      });
      expect(button).toHaveTextContent(label);

      await userEvent.click(button);
      expect(onChange).toHaveBeenCalledWith(next);
    },
  );
});
