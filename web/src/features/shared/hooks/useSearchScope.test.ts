import { act, renderHook } from '@testing-library/react';

import { useSearchScope } from './useSearchScope';

const KEY = 'test-search-scope';

describe('useSearchScope', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it.each([
    ['nothing stored', null, 'all'],
    ['the narrow scope stored', 'word', 'word'],
    ['another scope stored', 'question', 'all'],
    ['an unknown value stored', 'bogus', 'all'],
  ])('starts from the stored value: %s', (_name, stored, expected) => {
    if (stored !== null) {
      sessionStorage.setItem(KEY, stored);
    }
    const { result } = renderHook(() => useSearchScope(KEY, 'word'));
    expect(result.current.scope).toBe(expected);
  });

  it('persists the narrow choice and clears the entry when back to all', () => {
    const { result } = renderHook(() => useSearchScope(KEY, 'word'));

    act(() => result.current.setScope('word'));
    expect(result.current.scope).toBe('word');
    expect(sessionStorage.getItem(KEY)).toBe('word');

    act(() => result.current.setScope('all'));
    expect(result.current.scope).toBe('all');
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });
});
