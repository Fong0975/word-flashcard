import { act, renderHook } from '@testing-library/react';

import { useWordSearchScope } from './useWordSearchScope';

const KEY = 'test-word-search-scope';

describe('useWordSearchScope', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it.each([
    ['nothing stored', null, 'all'],
    ['word stored', 'word', 'word'],
    ['unknown value stored', 'bogus', 'all'],
  ])('starts from the stored value: %s', (_name, stored, expected) => {
    if (stored !== null) {
      sessionStorage.setItem(KEY, stored);
    }
    const { result } = renderHook(() => useWordSearchScope(KEY));
    expect(result.current.scope).toBe(expected);
  });

  it('persists a word-only choice and clears the entry when back to all', () => {
    const { result } = renderHook(() => useWordSearchScope(KEY));

    act(() => result.current.setScope('word'));
    expect(result.current.scope).toBe('word');
    expect(sessionStorage.getItem(KEY)).toBe('word');

    act(() => result.current.setScope('all'));
    expect(result.current.scope).toBe('all');
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });
});
