import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { MockInstance } from 'vitest';

import { Note } from '../../../types/api';
import { apiService } from '../../../lib/api';
import {
  TestMemoryRouter,
  getTestRouter,
} from '../../../test-utils/TestMemoryRouter';
import {
  NAVIGATED_AWAY_PATH,
  navigateAway,
} from '../../../test-utils/unsavedChanges';

import { NoteDetailPage } from './NoteDetailPage';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => ({
  ...(await vi.importActual('react-router-dom')),
  useNavigate: () => mockNavigate,
  useParams: () => ({ id: '1' }),
}));

const note: Note = {
  id: 1,
  title: 'My note',
  content: 'Some content',
  sort_order: 0,
  updated_at: '2026-07-10T10:00:00Z',
};

/**
 * Renders the page for the stored note and switches it into edit mode.
 *
 * @returns The user-event instance driving the page
 */
const renderInEditMode = async () => {
  const user = userEvent.setup();
  vi.spyOn(apiService, 'getNote').mockResolvedValue(note);

  render(
    <TestMemoryRouter>
      <NoteDetailPage />
    </TestMemoryRouter>,
  );
  await screen.findByRole('heading', { name: 'My note' });
  await user.click(screen.getByRole('button', { name: 'Edit' }));

  return user;
};

describe('NoteDetailPage unsaved changes', () => {
  let consoleErrorSpy: MockInstance;

  beforeEach(() => {
    mockNavigate.mockClear();
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    // DetailPageLayout renders the real Header, whose useDarkMode hook reads
    // window.matchMedia; jsdom doesn't implement it, so stub it out.
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    vi.restoreAllMocks();
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('navigates back without confirming when editing but nothing was changed', async () => {
    const user = await renderInEditMode();

    await user.click(screen.getByRole('button', { name: 'Go back' }));

    expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
    expect(mockNavigate).toHaveBeenCalledWith('/?tab=notes');
  });

  it.each([
    {
      name: 'the title was changed and the user discards',
      placeholder: 'Note title',
      choice: 'Discard changes',
      expectNavigation: true,
    },
    {
      name: 'the content was changed and the user discards',
      placeholder: 'Write your note...',
      choice: 'Discard changes',
      expectNavigation: true,
    },
    {
      name: 'the title was changed and the user keeps editing',
      placeholder: 'Note title',
      choice: 'Keep editing',
      expectNavigation: false,
    },
    {
      name: 'the content was changed and the user keeps editing',
      placeholder: 'Write your note...',
      choice: 'Keep editing',
      expectNavigation: false,
    },
  ])(
    'confirms before leaving when Back is pressed and $name',
    async ({ placeholder, choice, expectNavigation }) => {
      const user = await renderInEditMode();

      const input = screen.getByPlaceholderText(placeholder);
      await user.clear(input);
      await user.type(input, 'Edited text');
      await user.click(screen.getByRole('button', { name: 'Go back' }));

      expect(screen.getByText('Discard changes?')).toBeInTheDocument();
      expect(mockNavigate).not.toHaveBeenCalled();

      await user.click(screen.getByRole('button', { name: choice }));

      expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
      if (expectNavigation) {
        expect(mockNavigate).toHaveBeenCalledWith('/?tab=notes');
      } else {
        expect(mockNavigate).not.toHaveBeenCalled();
        expect(screen.getByPlaceholderText(placeholder)).toHaveValue(
          'Edited text',
        );
      }
    },
  );

  it.each([
    {
      name: 'asks for confirmation and stays put when dirty',
      edit: true,
      expectedPath: '/',
    },
    {
      name: 'navigates without confirmation when clean',
      edit: false,
      expectedPath: NAVIGATED_AWAY_PATH,
    },
  ])('navigating away while editing $name', async ({ edit, expectedPath }) => {
    const user = await renderInEditMode();

    if (edit) {
      await user.type(screen.getByPlaceholderText('Note title'), ' edited');
    }
    navigateAway();

    if (edit) {
      expect(screen.getByText('Discard changes?')).toBeInTheDocument();
    } else {
      expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
    }
    expect(getTestRouter().state.location.pathname).toBe(expectedPath);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it.each([
    { choice: 'Discard changes', expectedPath: NAVIGATED_AWAY_PATH },
    { choice: 'Keep editing', expectedPath: '/' },
  ])(
    'resolves a blocked navigation when the user picks "$choice"',
    async ({ choice, expectedPath }) => {
      const user = await renderInEditMode();
      await user.type(screen.getByPlaceholderText('Note title'), ' edited');
      navigateAway();

      await user.click(screen.getByRole('button', { name: choice }));

      expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
      expect(getTestRouter().state.location.pathname).toBe(expectedPath);
      expect(mockNavigate).not.toHaveBeenCalled();
    },
  );

  it('keeps the unsaved edits when the user picks "Keep editing"', async () => {
    const user = await renderInEditMode();
    await user.type(screen.getByPlaceholderText('Note title'), ' edited');
    navigateAway();

    await user.click(screen.getByRole('button', { name: 'Keep editing' }));

    expect(screen.getByPlaceholderText('Note title')).toHaveValue(
      'My note edited',
    );
  });

  it('does not block navigation that only changes the query string', async () => {
    const user = await renderInEditMode();
    await user.type(screen.getByPlaceholderText('Note title'), ' edited');

    act(() => {
      void getTestRouter().navigate('/?tab=words');
    });

    expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
    expect(getTestRouter().state.location.pathname).toBe('/');
    expect(getTestRouter().state.location.search).toBe('?tab=words');
    expect(screen.getByPlaceholderText('Note title')).toHaveValue(
      'My note edited',
    );
  });
});
