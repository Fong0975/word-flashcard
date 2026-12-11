import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';
import {
  createMemoryRouter,
  RouterProvider,
  type DataRouter,
} from 'react-router-dom';

const ChildrenContext = createContext<ReactNode>(null);

const ChildrenSlot = () => <>{useContext(ChildrenContext)}</>;

let latestRouter: DataRouter | null = null;

/**
 * The router most recently created by `TestMemoryRouter`, for tests that
 * need to drive navigation (e.g. simulate the user leaving the page).
 */
export const getTestRouter = (): DataRouter => {
  if (latestRouter === null) {
    throw new Error('No TestMemoryRouter has been rendered');
  }
  return latestRouter;
};

interface TestMemoryRouterProps {
  initialEntries?: string[];
  initialIndex?: number;
  children: ReactNode;
}

/**
 * Drop-in replacement for `MemoryRouter` that mounts a data router. Hooks
 * built on `useBlocker` (the unsaved-changes and quiz-exit guards) throw
 * under a plain `MemoryRouter`. Children sit under a splat route, so they can
 * still declare their own `<Routes>`, and re-rendering with new children
 * updates them in place.
 */
export const TestMemoryRouter = ({
  initialEntries,
  initialIndex,
  children,
}: TestMemoryRouterProps) => {
  const router = useMemo(
    () =>
      createMemoryRouter([{ path: '*', element: <ChildrenSlot /> }], {
        initialEntries,
        initialIndex,
      }),
    // The history is fixed at mount, like `MemoryRouter`'s.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    latestRouter = router;
  }, [router]);

  return (
    <ChildrenContext.Provider value={children}>
      <RouterProvider router={router} />
    </ChildrenContext.Provider>
  );
};
