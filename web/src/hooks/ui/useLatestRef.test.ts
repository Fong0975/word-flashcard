import { useEffect } from 'react';
import { renderHook } from '@testing-library/react';

import { useLatestRef } from './useLatestRef';

describe('useLatestRef', () => {
  const tests: {
    name: string;
    values: unknown[];
    expectedCurrent: unknown;
  }[] = [
    {
      name: 'holds the initial value after the first commit',
      values: ['a'],
      expectedCurrent: 'a',
    },
    {
      name: 'follows the value of the latest commit',
      values: ['a', 'b', 'c'],
      expectedCurrent: 'c',
    },
    {
      name: 'tracks undefined values',
      values: ['a', undefined],
      expectedCurrent: undefined,
    },
  ];

  tests.forEach(({ name, values, expectedCurrent }) => {
    it(name, () => {
      const { result, rerender } = renderHook(
        ({ value }: { value: unknown }) => useLatestRef(value),
        { initialProps: { value: values[0] } },
      );

      values.slice(1).forEach(value => rerender({ value }));

      expect(result.current.current).toBe(expectedCurrent);
    });
  });

  it('returns the same ref object across renders', () => {
    const { result, rerender } = renderHook(
      ({ value }: { value: number }) => useLatestRef(value),
      { initialProps: { value: 1 } },
    );
    const firstRef = result.current;

    rerender({ value: 2 });

    expect(result.current).toBe(firstRef);
  });

  it('is already updated when effects of the same commit run', () => {
    const seen: number[] = [];
    const { rerender } = renderHook(
      ({ value }: { value: number }) => {
        const ref = useLatestRef(value);
        // Reads the ref from a passive effect, as consumers do.
        useEffect(() => {
          seen.push(ref.current);
        });
      },
      { initialProps: { value: 1 } },
    );

    rerender({ value: 2 });

    expect(seen).toEqual([1, 2]);
  });
});
