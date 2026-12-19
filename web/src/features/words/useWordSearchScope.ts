import { useCallback, useState } from 'react';

import { WordSearchScope } from '../../hooks/useWords';

const DEFAULT_SCOPE: WordSearchScope = 'all';

const readStoredScope = (sessionKey: string): WordSearchScope => {
  try {
    return sessionStorage.getItem(sessionKey) === 'word'
      ? 'word'
      : DEFAULT_SCOPE;
  } catch {
    return DEFAULT_SCOPE;
  }
};

/**
 * Tracks which fields a word keyword search covers, persisted to
 * sessionStorage so the choice survives navigation within the browser session.
 *
 * @param sessionKey - sessionStorage key holding the choice.
 */
export const useWordSearchScope = (sessionKey: string) => {
  const [scope, setScopeState] = useState<WordSearchScope>(() =>
    readStoredScope(sessionKey),
  );

  const setScope = useCallback(
    (next: WordSearchScope) => {
      setScopeState(next);
      if (next === DEFAULT_SCOPE) {
        sessionStorage.removeItem(sessionKey);
      } else {
        sessionStorage.setItem(sessionKey, next);
      }
    },
    [sessionKey],
  );

  return { scope, setScope };
};
