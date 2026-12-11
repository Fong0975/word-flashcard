import type { ReactElement } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {
  TestMemoryRouter,
  getTestRouter,
} from '../../../test-utils/TestMemoryRouter';
import {
  navigateAway,
  NAVIGATED_AWAY_PATH,
} from '../../../test-utils/unsavedChanges';

import { QuestionFormModal } from './QuestionFormModal';

const renderModal = (ui: ReactElement) =>
  render(
    <TestMemoryRouter initialEntries={['/questions']}>{ui}</TestMemoryRouter>,
  );

describe('QuestionFormModal leaving the page by navigation', () => {
  const renderDirtyModal = async (onClose = vi.fn()) => {
    const user = userEvent.setup();
    renderModal(<QuestionFormModal isOpen onClose={onClose} mode='create' />);
    await user.type(
      screen.getByRole('textbox', { name: /Question/ }),
      'New question?',
    );
    return { user, onClose };
  };

  it('asks for confirmation and stays put when cancelled', async () => {
    const { user, onClose } = await renderDirtyModal();

    navigateAway();
    expect(await screen.findByText('Discard changes?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Keep editing' }));

    expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
    expect(getTestRouter().state.location.pathname).toBe('/questions');
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: /Question/ })).toHaveValue(
      'New question?',
    );
  });

  it('carries on navigating without calling onClose when confirmed', async () => {
    const { user, onClose } = await renderDirtyModal();

    navigateAway();
    await user.click(
      await screen.findByRole('button', { name: 'Discard changes' }),
    );

    await waitFor(() =>
      expect(getTestRouter().state.location.pathname).toBe(NAVIGATED_AWAY_PATH),
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  it('does not block a clean modal', async () => {
    const onClose = vi.fn();
    renderModal(<QuestionFormModal isOpen onClose={onClose} mode='create' />);

    navigateAway();

    await waitFor(() =>
      expect(getTestRouter().state.location.pathname).toBe(NAVIGATED_AWAY_PATH),
    );
    expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument();
  });
});
