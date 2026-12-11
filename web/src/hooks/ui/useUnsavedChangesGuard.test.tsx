import type { ReactNode } from 'react';
import { renderHook, act, waitFor } from '@testing-library/react';

import {
  TestMemoryRouter,
  getTestRouter,
} from '../../test-utils/TestMemoryRouter';

import { useUnsavedChangesGuard } from './useUnsavedChangesGuard';

interface GuardProps {
  isDirty: boolean;
  onLeave: () => void;
}

type GuardAction = 'requestLeave' | 'confirmLeave' | 'cancelLeave';

const createWrapper = (initialEntries: string[], initialIndex?: number) => {
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <TestMemoryRouter
      initialEntries={initialEntries}
      initialIndex={initialIndex}
    >
      {children}
    </TestMemoryRouter>
  );
  return Wrapper;
};

const renderGuard = (
  props: GuardProps,
  initialEntries: string[] = ['/start'],
  initialIndex?: number,
) =>
  renderHook((p: GuardProps) => useUnsavedChangesGuard(p), {
    initialProps: props,
    wrapper: createWrapper(initialEntries, initialIndex),
  });

const currentPath = () => {
  const { pathname, search } = getTestRouter().state.location;
  return pathname + search;
};

const navigateTo = async (to: string | number) => {
  const router = getTestRouter();
  await act(async () => {
    await (typeof to === 'number' ? router.navigate(to) : router.navigate(to));
  });
};

describe('useUnsavedChangesGuard', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('requestLeave / confirmLeave / cancelLeave', () => {
    it.each<{
      name: string;
      isDirty: boolean;
      actions: GuardAction[];
      expectedShowConfirm: boolean;
      expectedLeaveCalls: number;
    }>([
      {
        name: 'leaves immediately when clean',
        isDirty: false,
        actions: ['requestLeave'],
        expectedShowConfirm: false,
        expectedLeaveCalls: 1,
      },
      {
        name: 'shows the confirmation instead of leaving when dirty',
        isDirty: true,
        actions: ['requestLeave'],
        expectedShowConfirm: true,
        expectedLeaveCalls: 0,
      },
      {
        name: 'confirming runs onLeave and hides the confirmation',
        isDirty: true,
        actions: ['requestLeave', 'confirmLeave'],
        expectedShowConfirm: false,
        expectedLeaveCalls: 1,
      },
      {
        name: 'cancelling hides the confirmation without leaving',
        isDirty: true,
        actions: ['requestLeave', 'cancelLeave'],
        expectedShowConfirm: false,
        expectedLeaveCalls: 0,
      },
    ])(
      '$name',
      ({ isDirty, actions, expectedShowConfirm, expectedLeaveCalls }) => {
        const onLeave = vi.fn();
        const { result } = renderGuard({ isDirty, onLeave });

        actions.forEach(action => {
          act(() => {
            result.current[action]();
          });
        });

        expect(result.current.showConfirm).toBe(expectedShowConfirm);
        expect(onLeave).toHaveBeenCalledTimes(expectedLeaveCalls);
      },
    );
  });

  describe('blocked in-app navigation', () => {
    it.each<{
      name: string;
      resolve: 'confirmLeave' | 'cancelLeave';
      expectedPath: string;
    }>([
      {
        name: 'confirming proceeds to the destination without calling onLeave',
        resolve: 'confirmLeave',
        expectedPath: '/elsewhere',
      },
      {
        name: 'cancelling stays on the original location',
        resolve: 'cancelLeave',
        expectedPath: '/start',
      },
    ])('$name', async ({ resolve, expectedPath }) => {
      const onLeave = vi.fn();
      const { result } = renderGuard({ isDirty: true, onLeave });

      await navigateTo('/elsewhere');

      await waitFor(() => expect(result.current.showConfirm).toBe(true));
      expect(currentPath()).toBe('/start');

      act(() => {
        result.current[resolve]();
      });

      await waitFor(() => expect(currentPath()).toBe(expectedPath));
      await waitFor(() => expect(result.current.showConfirm).toBe(false));
      expect(onLeave).not.toHaveBeenCalled();
    });

    it('blocks a POP navigation while dirty', async () => {
      const { result } = renderGuard(
        { isDirty: true, onLeave: vi.fn() },
        ['/previous', '/start'],
        1,
      );

      await navigateTo(-1);

      await waitFor(() => expect(result.current.showConfirm).toBe(true));
      expect(currentPath()).toBe('/start');

      act(() => {
        result.current.confirmLeave();
      });

      await waitFor(() => expect(currentPath()).toBe('/previous'));
    });
  });

  describe('navigation that is not blocked', () => {
    it.each<{
      name: string;
      isDirty: boolean;
      destination: string;
      expectedPath: string;
    }>([
      {
        name: 'to another path while clean',
        isDirty: false,
        destination: '/elsewhere',
        expectedPath: '/elsewhere',
      },
      {
        name: 'when only the search params change while dirty',
        isDirty: true,
        destination: '/start?tab=2',
        expectedPath: '/start?tab=2',
      },
    ])('$name', async ({ isDirty, destination, expectedPath }) => {
      const { result } = renderGuard({ isDirty, onLeave: vi.fn() });

      await navigateTo(destination);

      await waitFor(() => expect(currentPath()).toBe(expectedPath));
      expect(result.current.showConfirm).toBe(false);
    });
  });

  describe('runUnguarded', () => {
    it('lets a page-initiated navigation through while dirty', async () => {
      const { result } = renderGuard({ isDirty: true, onLeave: vi.fn() });

      await act(async () => {
        result.current.runUnguarded(() => {
          void getTestRouter().navigate('/saved');
        });
      });

      await waitFor(() => expect(currentPath()).toBe('/saved'));
      expect(result.current.showConfirm).toBe(false);
    });

    it('blocks navigation again once the action has returned', async () => {
      const { result } = renderGuard({ isDirty: true, onLeave: vi.fn() });

      act(() => {
        result.current.runUnguarded(() => undefined);
      });
      await navigateTo('/elsewhere');

      await waitFor(() => expect(result.current.showConfirm).toBe(true));
      expect(currentPath()).toBe('/start');
    });
  });

  describe('beforeunload', () => {
    const dispatchBeforeUnload = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };

    it.each<{ name: string; isDirty: boolean; expectedPrevented: boolean }>([
      {
        name: 'prevents default while dirty',
        isDirty: true,
        expectedPrevented: true,
      },
      {
        name: 'does not intercept while clean',
        isDirty: false,
        expectedPrevented: false,
      },
    ])('$name', ({ isDirty, expectedPrevented }) => {
      renderGuard({ isDirty, onLeave: vi.fn() });

      expect(dispatchBeforeUnload()).toBe(expectedPrevented);
    });

    it('stops intercepting once the form becomes clean', () => {
      const { rerender } = renderGuard({ isDirty: true, onLeave: vi.fn() });
      expect(dispatchBeforeUnload()).toBe(true);

      rerender({ isDirty: false, onLeave: vi.fn() });

      expect(dispatchBeforeUnload()).toBe(false);
    });

    it('removes the listener on unmount', () => {
      const { unmount } = renderGuard({ isDirty: true, onLeave: vi.fn() });

      unmount();

      expect(dispatchBeforeUnload()).toBe(false);
    });
  });
});
