import { render as rtlRender, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import userEvent from '@testing-library/user-event';
import type { Mock, MockInstance } from 'vitest';

import { Word } from '../../../types/api';
import { FamiliarityLevel } from '../../../types/base';
import { apiService } from '../../../lib/api';
import {
  TestMemoryRouter,
  getTestRouter,
} from '../../../test-utils/TestMemoryRouter';
import {
  modalLeaveMethods,
  navigateAway,
  NAVIGATED_AWAY_PATH,
} from '../../../test-utils/unsavedChanges';

import { WordFormModal } from './WordFormModal';

const buildWord = (overrides: Partial<Word> = {}): Word => ({
  id: 1,
  word: 'apple',
  familiarity: FamiliarityLevel.RED,
  reminder: null,
  count_practise: 0,
  definitions: [],
  ...overrides,
});

const render = (ui: ReactElement) =>
  rtlRender(ui, { wrapper: TestMemoryRouter });

describe('WordFormModal', () => {
  let consoleErrorSpy: MockInstance;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(apiService, 'searchWords').mockResolvedValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
    consoleErrorSpy.mockRestore();
    vi.restoreAllMocks();
  });

  it('renders nothing when closed', () => {
    const { container } = render(
      <WordFormModal isOpen={false} onClose={vi.fn()} mode='create' />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('shows the create-mode title without the familiarity or reminder sections', () => {
    render(<WordFormModal isOpen onClose={vi.fn()} mode='create' />);

    expect(
      screen.getByRole('heading', { name: 'Add New Word' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Word' })).toHaveValue('');
    expect(screen.queryByText('Familiarity Level')).not.toBeInTheDocument();
    expect(screen.queryByText('Reminder')).not.toBeInTheDocument();
  });

  it('shows the edit-mode title with the word pre-filled and the familiarity/reminder sections', () => {
    render(
      <WordFormModal
        isOpen
        onClose={vi.fn()}
        mode='edit'
        word={buildWord({ reminder: 'call back' })}
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'Edit Word' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Word' })).toHaveValue('apple');
    expect(screen.getByText('Familiarity Level')).toBeInTheDocument();
    expect(screen.getByRole('checkbox')).toBeChecked();
    expect(screen.getByDisplayValue('call back')).toBeInTheDocument();
  });

  it('calls onClose when Cancel is clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<WordFormModal isOpen onClose={onClose} mode='create' />);

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes without confirming when the close button is clicked on an untouched form', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <WordFormModal isOpen onClose={onClose} mode='edit' word={buildWord()} />,
    );

    await user.click(screen.getByRole('button', { name: 'Close modal' }));

    expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not close when the backdrop is clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<WordFormModal isOpen onClose={onClose} mode='create' />);

    await user.click(screen.getByTestId('modal-backdrop'));

    expect(onClose).not.toHaveBeenCalled();
  });

  it.each(modalLeaveMethods)(
    'confirms before discarding unsaved changes when leaving via $via',
    async ({ leave }) => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      render(<WordFormModal isOpen onClose={onClose} mode='create' />);
      await user.type(screen.getByRole('textbox', { name: 'Word' }), 'banana');

      await leave(user);
      expect(screen.getByText('Discard changes?')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Keep editing' }));

      expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
      expect(onClose).not.toHaveBeenCalled();
      expect(screen.getByRole('textbox', { name: 'Word' })).toHaveValue(
        'banana',
      );

      await leave(user);
      await user.click(screen.getByRole('button', { name: 'Discard changes' }));

      expect(onClose).toHaveBeenCalledTimes(1);
    },
  );

  it('confirms before leaving the page by navigation and carries on once confirmed', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<WordFormModal isOpen onClose={onClose} mode='create' />);
    await user.type(screen.getByRole('textbox', { name: 'Word' }), 'banana');

    navigateAway();
    expect(screen.getByText('Discard changes?')).toBeInTheDocument();
    expect(getTestRouter().state.location.pathname).toBe('/');

    await user.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
    expect(getTestRouter().state.location.pathname).toBe('/');
    expect(screen.getByRole('textbox', { name: 'Word' })).toHaveValue('banana');

    navigateAway();
    await user.click(screen.getByRole('button', { name: 'Discard changes' }));

    expect(getTestRouter().state.location.pathname).toBe(NAVIGATED_AWAY_PATH);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('does not block navigation while the form is untouched', () => {
    render(<WordFormModal isOpen onClose={vi.fn()} mode='create' />);

    navigateAway();

    expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
    expect(getTestRouter().state.location.pathname).toBe(NAVIGATED_AWAY_PATH);
  });

  it('creates a new word and notifies the parent', async () => {
    const user = userEvent.setup();
    const createWordSpy = vi
      .spyOn(apiService, 'createWord')
      .mockResolvedValue(buildWord());
    const onClose = vi.fn();
    const onWordSaved = vi.fn();
    render(
      <WordFormModal
        isOpen
        onClose={onClose}
        onWordSaved={onWordSaved}
        mode='create'
      />,
    );

    await user.type(screen.getByRole('textbox', { name: 'Word' }), 'banana');
    await user.click(screen.getByRole('button', { name: 'Add Word' }));

    await waitFor(() =>
      expect(createWordSpy).toHaveBeenCalledWith({ word: 'banana' }),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onWordSaved).toHaveBeenCalledWith('banana');
  });

  it('blocks submission and shows an error when the word already exists', async () => {
    const user = userEvent.setup();
    (apiService.searchWords as Mock).mockResolvedValue([
      buildWord({ word: 'banana' }),
    ]);
    const createWordSpy = vi.spyOn(apiService, 'createWord');
    render(<WordFormModal isOpen onClose={vi.fn()} mode='create' />);

    await user.type(screen.getByRole('textbox', { name: 'Word' }), 'banana');
    await user.click(screen.getByRole('button', { name: 'Add Word' }));

    expect(
      await screen.findByText('Word "banana" already exists'),
    ).toBeInTheDocument();
    expect(createWordSpy).not.toHaveBeenCalled();
  });

  it('navigates to word detail and closes the modal when a suggestion is clicked', async () => {
    // The suggestion search is debounced; fake timers let `findBy*` step
    // through the delay instead of waiting for it in real time.
    vi.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const suggestedWord = buildWord({ id: 2, word: 'apple' });
    (apiService.searchWords as Mock).mockResolvedValue([suggestedWord]);
    const onClose = vi.fn();
    const onOpenWordDetail = vi.fn();
    render(
      <WordFormModal
        isOpen
        onClose={onClose}
        onOpenWordDetail={onOpenWordDetail}
        mode='create'
      />,
    );

    await user.type(screen.getByRole('textbox', { name: 'Word' }), 'app');

    const suggestionButton = await screen.findByRole('button', {
      name: 'apple',
    });
    await user.click(suggestionButton);

    expect(onOpenWordDetail).toHaveBeenCalledWith(suggestedWord);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('opens the suggested word without confirming even though the form is dirty', async () => {
    vi.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const suggestedWord = buildWord({ id: 2, word: 'apple' });
    (apiService.searchWords as Mock).mockResolvedValue([suggestedWord]);
    const onOpenWordDetail = vi.fn(() => {
      void getTestRouter().navigate('/word/apple');
    });
    render(
      <WordFormModal
        isOpen
        onClose={vi.fn()}
        onOpenWordDetail={onOpenWordDetail}
        mode='create'
      />,
    );
    await user.type(screen.getByRole('textbox', { name: 'Word' }), 'app');

    await user.click(await screen.findByRole('button', { name: 'apple' }));

    expect(onOpenWordDetail).toHaveBeenCalledWith(suggestedWord);
    expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
    expect(getTestRouter().state.location.pathname).toBe('/word/apple');
  });

  it('toggles the reminder checkbox', async () => {
    const user = userEvent.setup();
    render(
      <WordFormModal isOpen onClose={vi.fn()} mode='edit' word={buildWord()} />,
    );

    const checkbox = screen.getByRole('checkbox');
    const textInput = screen.getByPlaceholderText('Enter reminder note...');

    expect(checkbox).not.toBeChecked();
    expect(textInput).toBeDisabled();

    await user.click(checkbox);

    expect(checkbox).toBeChecked();
    expect(textInput).toBeEnabled();
  });

  it('updates the reminder text input', async () => {
    const user = userEvent.setup();
    render(
      <WordFormModal
        isOpen
        onClose={vi.fn()}
        mode='edit'
        word={buildWord({ reminder: 'call back' })}
      />,
    );

    const textInput = screen.getByDisplayValue('call back');
    await user.clear(textInput);
    await user.type(textInput, 'renewed reminder');

    expect(screen.getByDisplayValue('renewed reminder')).toBeInTheDocument();
  });
});
