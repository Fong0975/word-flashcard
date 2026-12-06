import { useState } from 'react';

const depsChanged = (
  previous: readonly unknown[] | null,
  next: readonly unknown[],
): boolean =>
  previous === null ||
  previous.length !== next.length ||
  next.some((value, index) => !Object.is(value, previous[index]));

/**
 * Runs `sync` during render on the first render and whenever `deps` change,
 * so state derived from props is reset without painting a stale frame first.
 * This replaces an effect whose only job is to call setState.
 *
 * `sync` must be idempotent and only call state setters of the calling
 * component, because React re-renders immediately after they are called.
 *
 * @param deps - Values that trigger a new sync when any of them changes
 *   (compared with Object.is).
 * @param sync - Applies the state updates for the current `deps`.
 */
export const useSyncOnChange = (
  deps: readonly unknown[],
  sync: () => void,
): void => {
  const [syncedDeps, setSyncedDeps] = useState<readonly unknown[] | null>(null);

  if (depsChanged(syncedDeps, deps)) {
    setSyncedDeps(deps);
    sync();
  }
};
