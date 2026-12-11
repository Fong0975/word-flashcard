import { useCallback, useEffect, useRef, useState } from 'react';
import { useBlocker, type BlockerFunction } from 'react-router-dom';

interface UseUnsavedChangesGuardOptions {
  /** Whether leaving would discard unsaved edits or interrupt work in progress */
  isDirty: boolean;
  /**
   * Called to actually leave, either immediately (clean) or once the user
   * confirms an in-app leave control.
   */
  onLeave: () => void;
}

interface UseUnsavedChangesGuardReturn {
  /** Whether the leave confirmation should be on screen */
  showConfirm: boolean;
  /** Leaves through the in-app control: confirms first while dirty */
  requestLeave: () => void;
  /**
   * Confirms the pending leave. A navigation that was blocked (header link,
   * browser back) carries on to where it was heading; an in-app leave
   * control runs `onLeave`.
   */
  confirmLeave: () => void;
  /** Dismisses the confirmation and stays on the page */
  cancelLeave: () => void;
  /**
   * Runs a navigation the page starts itself (e.g. redirecting after a
   * successful save) without the guard intercepting it.
   */
  runUnguarded: (action: () => void) => void;
}

/**
 * Guards against losing unsaved edits or in-progress work when leaving a page
 * or closing a modal. While dirty it intercepts:
 * - any in-app navigation to another route (header logo, links, the browser
 *   back button), through the router's blocker;
 * - an in-app leave control, via `requestLeave`;
 * - closing or refreshing the tab, through the browser's native prompt.
 *
 * Navigation that only changes the query string or hash stays on the same
 * page and is never blocked. Requires a data router (`RouterProvider`),
 * since `useBlocker` is not available under `BrowserRouter`.
 *
 * @param options.isDirty - Whether leaving would discard unsaved edits
 * @param options.onLeave - Leaves the page or closes the modal
 * @returns Confirmation visibility plus the request/confirm/cancel handlers
 */
export const useUnsavedChangesGuard = ({
  isDirty,
  onLeave,
}: UseUnsavedChangesGuardOptions): UseUnsavedChangesGuardReturn => {
  const [isLeaveRequested, setIsLeaveRequested] = useState(false);
  // Blockers are evaluated synchronously inside `navigate()`, so a flag that
  // is raised only around the call is enough to let one navigation through.
  const isBypassedRef = useRef(false);

  const shouldBlock = useCallback<BlockerFunction>(
    ({ currentLocation, nextLocation }) =>
      isDirty &&
      !isBypassedRef.current &&
      currentLocation.pathname !== nextLocation.pathname,
    [isDirty],
  );
  const blocker = useBlocker(shouldBlock);
  const isNavigationBlocked = blocker.state === 'blocked';

  // Show the browser's native dialog when the user tries to close or refresh the tab.
  useEffect(() => {
    if (!isDirty) {
      return;
    }
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const runUnguarded = useCallback((action: () => void) => {
    isBypassedRef.current = true;
    try {
      action();
    } finally {
      isBypassedRef.current = false;
    }
  }, []);

  const requestLeave = () => {
    if (isDirty) {
      setIsLeaveRequested(true);
    } else {
      onLeave();
    }
  };

  const confirmLeave = () => {
    setIsLeaveRequested(false);
    if (isNavigationBlocked) {
      blocker.proceed();
    } else {
      runUnguarded(onLeave);
    }
  };

  const cancelLeave = () => {
    setIsLeaveRequested(false);
    if (isNavigationBlocked) {
      blocker.reset();
    }
  };

  return {
    showConfirm: isLeaveRequested || isNavigationBlocked,
    requestLeave,
    confirmLeave,
    cancelLeave,
    runUnguarded,
  };
};
