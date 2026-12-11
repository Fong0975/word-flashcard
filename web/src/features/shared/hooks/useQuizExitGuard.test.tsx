import type { ReactNode } from 'react';
import { renderHook, act, waitFor } from '@testing-library/react';

import {
  TestMemoryRouter,
  getTestRouter,
} from '../../../test-utils/TestMemoryRouter';

import { useQuizExitGuard } from './useQuizExitGuard';

interface ExitGuardProps {
  isActive: boolean;
  onExit: () => void;
}

const Wrapper = ({ children }: { children: ReactNode }) => (
  <TestMemoryRouter initialEntries={['/quiz']}>{children}</TestMemoryRouter>
);

const renderExitGuard = (props: ExitGuardProps) =>
  renderHook((p: ExitGuardProps) => useQuizExitGuard(p), {
    initialProps: props,
    wrapper: Wrapper,
  });

const navigateAway = async () => {
  await act(async () => {
    await getTestRouter().navigate('/elsewhere');
  });
};

describe('useQuizExitGuard', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('handleBackButton / handleExitConfirm / handleExitCancel', () => {
    it.each<{
      name: string;
      isActive: boolean;
      actions: Array<
        'handleBackButton' | 'handleExitConfirm' | 'handleExitCancel'
      >;
      expectedShowExitConfirm: boolean;
      expectedExitCalls: number;
    }>([
      {
        name: 'exits immediately when inactive',
        isActive: false,
        actions: ['handleBackButton'],
        expectedShowExitConfirm: false,
        expectedExitCalls: 1,
      },
      {
        name: 'shows the confirmation instead of exiting while active',
        isActive: true,
        actions: ['handleBackButton'],
        expectedShowExitConfirm: true,
        expectedExitCalls: 0,
      },
      {
        name: 'confirming hides the dialog and exits',
        isActive: true,
        actions: ['handleBackButton', 'handleExitConfirm'],
        expectedShowExitConfirm: false,
        expectedExitCalls: 1,
      },
      {
        name: 'cancelling hides the dialog without exiting',
        isActive: true,
        actions: ['handleBackButton', 'handleExitCancel'],
        expectedShowExitConfirm: false,
        expectedExitCalls: 0,
      },
    ])(
      '$name',
      ({ isActive, actions, expectedShowExitConfirm, expectedExitCalls }) => {
        const onExit = vi.fn();
        const { result } = renderExitGuard({ isActive, onExit });

        actions.forEach(action => {
          act(() => {
            result.current[action]();
          });
        });

        expect(result.current.showExitConfirm).toBe(expectedShowExitConfirm);
        expect(onExit).toHaveBeenCalledTimes(expectedExitCalls);
      },
    );
  });

  describe('in-app navigation', () => {
    it('blocks navigation while active and proceeds on confirm without calling onExit', async () => {
      const onExit = vi.fn();
      const { result } = renderExitGuard({ isActive: true, onExit });

      await navigateAway();

      await waitFor(() => expect(result.current.showExitConfirm).toBe(true));
      expect(getTestRouter().state.location.pathname).toBe('/quiz');

      act(() => {
        result.current.handleExitConfirm();
      });

      await waitFor(() =>
        expect(getTestRouter().state.location.pathname).toBe('/elsewhere'),
      );
      expect(onExit).not.toHaveBeenCalled();
    });

    it('stays on the page when the blocked navigation is cancelled', async () => {
      const { result } = renderExitGuard({ isActive: true, onExit: vi.fn() });

      await navigateAway();
      await waitFor(() => expect(result.current.showExitConfirm).toBe(true));

      act(() => {
        result.current.handleExitCancel();
      });

      await waitFor(() => expect(result.current.showExitConfirm).toBe(false));
      expect(getTestRouter().state.location.pathname).toBe('/quiz');
    });

    it('does not block navigation while inactive', async () => {
      const { result } = renderExitGuard({ isActive: false, onExit: vi.fn() });

      await navigateAway();

      await waitFor(() =>
        expect(getTestRouter().state.location.pathname).toBe('/elsewhere'),
      );
      expect(result.current.showExitConfirm).toBe(false);
    });
  });

  describe('beforeunload', () => {
    it.each<{ name: string; isActive: boolean; expectedPrevented: boolean }>([
      {
        name: 'prevents default while active',
        isActive: true,
        expectedPrevented: true,
      },
      {
        name: 'does not intercept while inactive',
        isActive: false,
        expectedPrevented: false,
      },
    ])('$name', ({ isActive, expectedPrevented }) => {
      renderExitGuard({ isActive, onExit: vi.fn() });

      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(expectedPrevented);
    });
  });
});
