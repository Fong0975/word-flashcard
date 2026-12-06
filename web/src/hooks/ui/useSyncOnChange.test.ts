import { renderHook } from '@testing-library/react';

import { useSyncOnChange } from './useSyncOnChange';

describe('useSyncOnChange', () => {
  const tests: {
    name: string;
    depsSequence: unknown[][];
    expectedSyncCalls: number;
  }[] = [
    {
      name: 'syncs once on the first render',
      depsSequence: [['a']],
      expectedSyncCalls: 1,
    },
    {
      name: 'does not sync again when deps are unchanged',
      depsSequence: [['a'], ['a'], ['a']],
      expectedSyncCalls: 1,
    },
    {
      name: 'syncs again for every change of deps',
      depsSequence: [['a'], ['b'], ['b'], ['c']],
      expectedSyncCalls: 3,
    },
    {
      name: 'compares deps with Object.is',
      depsSequence: [[NaN], [NaN], [0], [-0]],
      expectedSyncCalls: 3,
    },
    {
      name: 'syncs when the number of deps changes',
      depsSequence: [['a'], ['a', 'b']],
      expectedSyncCalls: 2,
    },
  ];

  tests.forEach(({ name, depsSequence, expectedSyncCalls }) => {
    it(name, () => {
      const sync = vi.fn();
      const { rerender } = renderHook(
        ({ deps }: { deps: unknown[] }) => useSyncOnChange(deps, sync),
        { initialProps: { deps: depsSequence[0] } },
      );

      depsSequence.slice(1).forEach(deps => rerender({ deps }));

      expect(sync).toHaveBeenCalledTimes(expectedSyncCalls);
    });
  });
});
