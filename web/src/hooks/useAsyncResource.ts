import { useCallback, useEffect, useState } from 'react';

import { getApiErrorMessage } from '../lib/apiErrorMessage';

import { useLatestRef } from './ui/useLatestRef';
import { useSyncOnChange } from './ui/useSyncOnChange';

interface UseAsyncResourceOptions<T> {
  /** Loads the resource. Called again whenever the request is re-triggered. */
  fetcher: () => Promise<T>;
  /** Fallback message used when the rejection carries no message of its own. */
  errorMessage: string;
  /**
   * Identifies what is being fetched (e.g. a route param). A new key starts a
   * new request and discards the response of any request still in flight.
   */
  requestKey?: string | number;
  /**
   * When false nothing is fetched and `isLoading` stays false. Switching from
   * false to true starts a fresh request.
   * @default true
   */
  enabled?: boolean;
  /**
   * Re-fetches on this interval (in milliseconds) while enabled. Polls run
   * silently: they do not flip `isLoading` back to true.
   */
  pollIntervalMs?: number;
}

type DataUpdate<T> = T | null | ((previous: T | null) => T | null);

interface UseAsyncResourceReturn<T> {
  /** Last successfully loaded value, kept while a new request is loading. */
  data: T | null;
  /** True from the moment a request is (re)triggered until it settles. */
  isLoading: boolean;
  /** Message of the latest failed request, or null while loading or on success. */
  error: string | null;
  /** Re-runs the fetcher and shows the loading state until it settles. */
  refetch: () => void;
  /** Overwrites `data` locally, e.g. with the response of a mutation. */
  setData: (update: DataUpdate<T>) => void;
}

interface SettledState<T> {
  token: string | null;
  data: T | null;
  error: string | null;
}

/**
 * Owns the `data / isLoading / error / refetch` lifecycle of a single async
 * resource, replacing hand-written fetch-on-mount effects.
 *
 * `isLoading` is derived from the current request token instead of being set
 * inside an effect, so no state is updated synchronously by the effect itself.
 * Responses that arrive after the request key changed, a refetch was issued, or
 * the component unmounted are ignored, so a stale response can never overwrite
 * a newer one. The in-flight request is not aborted because `apiService`
 * disables its own timeout whenever a caller supplies an `AbortSignal`.
 *
 * `fetcher` and `errorMessage` are read through refs, so inline functions do
 * not re-trigger the request; use `requestKey` to express "fetch something
 * else".
 */
export const useAsyncResource = <T>({
  fetcher,
  errorMessage,
  requestKey,
  enabled = true,
  pollIntervalMs,
}: UseAsyncResourceOptions<T>): UseAsyncResourceReturn<T> => {
  const [settled, setSettled] = useState<SettledState<T>>({
    token: null,
    data: null,
    error: null,
  });
  const [reloadCount, setReloadCount] = useState(0);
  const [pollTick, setPollTick] = useState(0);

  const fetcherRef = useLatestRef(fetcher);
  const errorMessageRef = useLatestRef(errorMessage);

  useSyncOnChange([enabled], () => {
    if (enabled) {
      setReloadCount(count => count + 1);
    }
  });

  const token = `${String(requestKey)}#${reloadCount}`;

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let isStale = false;
    new Promise<T>(resolve => resolve(fetcherRef.current())).then(
      data => {
        if (!isStale) {
          setSettled({ token, data, error: null });
        }
      },
      error => {
        if (!isStale) {
          setSettled(previous => ({
            token,
            data: previous.data,
            error: getApiErrorMessage(error, errorMessageRef.current),
          }));
        }
      },
    );

    return () => {
      isStale = true;
    };
  }, [enabled, token, pollTick, fetcherRef, errorMessageRef]);

  useEffect(() => {
    if (!enabled || !pollIntervalMs) {
      return;
    }

    const timer = setInterval(
      () => setPollTick(tick => tick + 1),
      pollIntervalMs,
    );
    return () => clearInterval(timer);
  }, [enabled, pollIntervalMs]);

  const refetch = useCallback(() => {
    setReloadCount(count => count + 1);
  }, []);

  const setData = useCallback((update: DataUpdate<T>) => {
    setSettled(previous => ({
      ...previous,
      data:
        typeof update === 'function'
          ? (update as (previous: T | null) => T | null)(previous.data)
          : update,
    }));
  }, []);

  const isLoading = enabled && settled.token !== token;

  return {
    data: settled.data,
    isLoading,
    error: isLoading ? null : settled.error,
    refetch,
    setData,
  };
};
