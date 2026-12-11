import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { TestMemoryRouter } from '../../../test-utils/TestMemoryRouter';

import { InvalidQuizConfigScreen } from './InvalidQuizConfigScreen';

beforeEach(() => {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
});

afterEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove('dark');
  vi.restoreAllMocks();
});

describe('InvalidQuizConfigScreen', () => {
  it('calls onBackToHome when the layout back button is clicked', async () => {
    const user = userEvent.setup();
    const onBackToHome = vi.fn();
    render(
      <TestMemoryRouter>
        <InvalidQuizConfigScreen onBackToHome={onBackToHome} />
      </TestMemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Go back' }));
    expect(onBackToHome).toHaveBeenCalledTimes(1);
  });
});
