import { act, screen } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

import { getTestRouter } from './TestMemoryRouter';

/** Where `navigateAway` sends the router. */
export const NAVIGATED_AWAY_PATH = '/__navigated-away__';

/**
 * Simulates the user leaving the page through an in-app navigation that the
 * page does not control (the header logo, a link, the browser back button).
 * Needs the component under test to be rendered inside `TestMemoryRouter`.
 */
export const navigateAway = (): void => {
  act(() => {
    void getTestRouter().navigate(NAVIGATED_AWAY_PATH);
  });
};

/** One way a user can try to close a form modal without saving. */
export interface ModalLeaveMethod {
  via: string;
  leave: (user: UserEvent) => Promise<void>;
}

/**
 * Every control that closes a form modal and must be covered by the unsaved
 * changes confirmation, for use as an `it.each` table. Leaving the page by
 * navigation is covered separately: confirming it carries on navigating
 * instead of closing the modal.
 */
export const modalLeaveMethods: ModalLeaveMethod[] = [
  {
    via: 'the close button',
    leave: user =>
      user.click(screen.getByRole('button', { name: 'Close modal' })),
  },
  { via: 'Escape', leave: user => user.keyboard('{Escape}') },
];
