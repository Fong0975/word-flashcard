import { useCallback, useState } from 'react';

/** Which fields a keyword search covers: all of them, or only the narrow one. */
export type SearchScope<TNarrow extends string> = 'all' | TNarrow;

/**
 * Tracks which fields a keyword search covers, persisted to sessionStorage so
 * the choice survives navigation within the browser session.
 *
 * @param sessionKey - sessionStorage key holding the choice.
 * @param narrowScope - Value of the narrow scope, e.g. `word`; any other
 *   stored value falls back to `all`.
 */
export const useSearchScope = <TNarrow extends string>(
  sessionKey: string,
  narrowScope: TNarrow,
) => {
  const [scope, setScopeState] = useState<SearchScope<TNarrow>>(() => {
    try {
      return sessionStorage.getItem(sessionKey) === narrowScope
        ? narrowScope
        : 'all';
    } catch {
      return 'all';
    }
  });

  const setScope = useCallback(
    (next: SearchScope<TNarrow>) => {
      setScopeState(next);
      if (next === 'all') {
        sessionStorage.removeItem(sessionKey);
      } else {
        sessionStorage.setItem(sessionKey, next);
      }
    },
    [sessionKey],
  );

  return { scope, setScope };
};
