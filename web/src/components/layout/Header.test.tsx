import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { useUnsavedChangesGuard } from '../../hooks/ui/useUnsavedChangesGuard';
import {
  getTestRouter,
  TestMemoryRouter,
} from '../../test-utils/TestMemoryRouter';

import { Header } from './Header';

const GuardedPage = ({ isDirty }: { isDirty: boolean }) => {
  const { showConfirm } = useUnsavedChangesGuard({
    isDirty,
    onLeave: vi.fn(),
  });
  return showConfirm ? <p>Confirm leave</p> : null;
};

const mockMatchMedia = (matches: boolean) => {
  window.matchMedia = vi.fn().mockReturnValue({
    matches,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
};

describe('Header', () => {
  afterEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    vi.restoreAllMocks();
  });

  it('renders the home link and the info and settings entry points', () => {
    mockMatchMedia(false);
    render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: /Flashcard/ });
    expect(link).toHaveAttribute('href', '/');

    // Full coverage of the info panel and of the data management dropdown
    // lives in InfoMenu.test.tsx and DataManagementMenu.test.tsx; this just
    // checks Header wires them in.
    expect(screen.getByRole('button', { name: 'Info' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Settings' }),
    ).toBeInTheDocument();
  });

  it('toggles the dark mode label when clicked', async () => {
    mockMatchMedia(false);
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>,
    );

    const toggle = screen.getByRole('button', {
      name: 'Switch to dark mode',
    });

    await user.click(toggle);

    expect(
      screen.getByRole('button', { name: 'Switch to light mode' }),
    ).toBeInTheDocument();
  });

  it.each([
    { isDirty: true, path: '/note/1', confirmShown: true },
    { isDirty: false, path: '/', confirmShown: false },
  ])(
    'clicking the logo link with isDirty=$isDirty ends up at $path',
    async ({ isDirty, path, confirmShown }) => {
      mockMatchMedia(false);
      const user = userEvent.setup();
      render(
        <TestMemoryRouter initialEntries={['/note/1']}>
          <Header />
          <GuardedPage isDirty={isDirty} />
        </TestMemoryRouter>,
      );

      await user.click(screen.getByRole('link', { name: /Flashcard/ }));

      await waitFor(() => {
        expect(getTestRouter().state.location.pathname).toBe(path);
        expect(screen.queryByText('Confirm leave') !== null).toBe(confirmShown);
      });
    },
  );
});
