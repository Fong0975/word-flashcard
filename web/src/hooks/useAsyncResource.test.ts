import { act, renderHook, waitFor } from '@testing-library/react';
import type { MockInstance } from 'vitest';

import { useAsyncResource } from './useAsyncResource';

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason: unknown) => void;
}

const createDeferred = <T>(): Deferred<T> => {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe('useAsyncResource', () => {
  let consoleErrorSpy: MockInstance;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    vi.useRealTimers();
  });

  it('is loading on the first render and exposes the fetched data', async () => {
    const fetcher = vi.fn().mockResolvedValue({ id: 1 });
    const { result } = renderHook(() =>
      useAsyncResource({ fetcher, errorMessage: 'failed' }),
    );

    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toBeNull();

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toEqual({ id: 1 });
    expect(result.current.error).toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it.each<[string, unknown, string]>([
    ['uses the message of an Error rejection', new Error('boom'), 'boom'],
    ['falls back to errorMessage for a non-Error rejection', 'x', 'fallback'],
  ])('%s', async (_name, rejection, expectedError) => {
    const fetcher = vi.fn().mockRejectedValue(rejection);
    const { result } = renderHook(() =>
      useAsyncResource({ fetcher, errorMessage: 'fallback' }),
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBe(expectedError);
    expect(result.current.data).toBeNull();
  });

  it('turns a synchronously throwing fetcher into an error', async () => {
    const fetcher = vi.fn(() => {
      throw new Error('sync failure');
    });
    const { result } = renderHook(() =>
      useAsyncResource({ fetcher, errorMessage: 'fallback' }),
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBe('sync failure');
  });

  it('does not fetch and never loads while disabled', () => {
    const fetcher = vi.fn();
    const { result } = renderHook(() =>
      useAsyncResource({ fetcher, errorMessage: 'failed', enabled: false }),
    );

    expect(fetcher).not.toHaveBeenCalled();
    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeNull();
  });

  it('starts a fresh request each time it becomes enabled', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce('first')
      .mockResolvedValueOnce('second');
    const { result, rerender } = renderHook(
      ({ enabled }: { enabled: boolean }) =>
        useAsyncResource({ fetcher, errorMessage: 'failed', enabled }),
      { initialProps: { enabled: true } },
    );
    await waitFor(() => expect(result.current.data).toBe('first'));

    rerender({ enabled: false });
    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBe('first');

    rerender({ enabled: true });
    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.data).toBe('second'));
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('refetches when the request key changes and ignores the stale response', async () => {
    const slow = createDeferred<string>();
    const fast = createDeferred<string>();
    const fetcher = vi
      .fn()
      .mockReturnValueOnce(slow.promise)
      .mockReturnValueOnce(fast.promise);
    const { result, rerender } = renderHook(
      ({ requestKey }: { requestKey: string }) =>
        useAsyncResource({ fetcher, errorMessage: 'failed', requestKey }),
      { initialProps: { requestKey: 'a' } },
    );

    rerender({ requestKey: 'b' });
    expect(result.current.isLoading).toBe(true);

    await act(async () => {
      fast.resolve('data-b');
    });
    await waitFor(() => expect(result.current.data).toBe('data-b'));

    await act(async () => {
      slow.resolve('data-a');
    });
    expect(result.current.data).toBe('data-b');
    expect(result.current.isLoading).toBe(false);
  });

  it('does not refetch when only the fetcher identity changes', async () => {
    const first = vi.fn().mockResolvedValue('one');
    const second = vi.fn().mockResolvedValue('two');
    const { result, rerender } = renderHook(
      ({ fetcher }: { fetcher: () => Promise<string> }) =>
        useAsyncResource({ fetcher, errorMessage: 'failed' }),
      { initialProps: { fetcher: first } },
    );
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    rerender({ fetcher: second });

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
  });

  it('refetch shows the loading state and replaces the data', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce('first')
      .mockResolvedValueOnce('second');
    const { result } = renderHook(() =>
      useAsyncResource({ fetcher, errorMessage: 'failed' }),
    );
    await waitFor(() => expect(result.current.data).toBe('first'));

    act(() => {
      result.current.refetch();
    });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.error).toBeNull();
    await waitFor(() => expect(result.current.data).toBe('second'));
    expect(result.current.isLoading).toBe(false);
  });

  it('keeps the previous data when a refetch fails and clears the error on recovery', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce('first')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce('third');
    const { result } = renderHook(() =>
      useAsyncResource({ fetcher, errorMessage: 'failed' }),
    );
    await waitFor(() => expect(result.current.data).toBe('first'));

    act(() => result.current.refetch());
    await waitFor(() => expect(result.current.error).toBe('offline'));
    expect(result.current.data).toBe('first');

    act(() => result.current.refetch());
    await waitFor(() => expect(result.current.data).toBe('third'));
    expect(result.current.error).toBeNull();
  });

  it.each<
    [
      string,
      string | ((previous: string | null) => string | null),
      string | null,
    ]
  >([
    ['a value', 'local', 'local'],
    ['null', null, null],
    [
      'an updater function',
      previous => `${previous}-updated`,
      'loaded-updated',
    ],
  ])(
    'setData accepts %s without a loading state',
    async (_name, update, expected) => {
      const fetcher = vi.fn().mockResolvedValue('loaded');
      const { result } = renderHook(() =>
        useAsyncResource<string>({ fetcher, errorMessage: 'failed' }),
      );
      await waitFor(() => expect(result.current.data).toBe('loaded'));

      act(() => result.current.setData(update));

      expect(result.current.data).toBe(expected);
      expect(result.current.isLoading).toBe(false);
      expect(fetcher).toHaveBeenCalledTimes(1);
    },
  );

  it('polls on the interval without flipping back to loading', async () => {
    vi.useFakeTimers();
    const fetcher = vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(2);
    const { result } = renderHook(() =>
      useAsyncResource({
        fetcher,
        errorMessage: 'failed',
        pollIntervalMs: 1000,
      }),
    );

    // State updates triggered by fake timers must be flushed inside act,
    // otherwise React never re-renders and the effect never re-runs.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(result.current.data).toBe(1);
    expect(fetcher).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });

    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(result.current.data).toBe(2);
    expect(result.current.isLoading).toBe(false);
  });

  it('does not poll while disabled', async () => {
    vi.useFakeTimers();
    const fetcher = vi.fn().mockResolvedValue(1);
    renderHook(() =>
      useAsyncResource({
        fetcher,
        errorMessage: 'failed',
        enabled: false,
        pollIntervalMs: 1000,
      }),
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });

    expect(fetcher).not.toHaveBeenCalled();
  });

  it('ignores a response that arrives after unmount', async () => {
    const deferred = createDeferred<string>();
    const fetcher = vi.fn().mockReturnValue(deferred.promise);
    const { result, unmount } = renderHook(() =>
      useAsyncResource({ fetcher, errorMessage: 'failed' }),
    );

    unmount();
    await act(async () => {
      deferred.resolve('late');
    });

    expect(result.current.data).toBeNull();
  });
});
