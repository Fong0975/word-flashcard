import { useAsyncResource } from '../../../hooks/useAsyncResource';

interface UseAsyncOnOpenOptions<T> {
  isOpen: boolean;
  fetcher: () => Promise<T>;
  errorMessage: string;
}

interface UseAsyncOnOpenReturn<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  /** Re-runs fetcher on demand, e.g. from a manual refresh button. */
  refetch: () => void;
}

/**
 * Fetches data whenever `isOpen` becomes true (e.g. a modal opening),
 * tracking loading/error state around the request. Also exposes `refetch`
 * for re-running the same fetch on demand without waiting for `isOpen` to
 * transition again. While closed, nothing is fetched and `loading` is false.
 */
export const useAsyncOnOpen = <T>({
  isOpen,
  fetcher,
  errorMessage,
}: UseAsyncOnOpenOptions<T>): UseAsyncOnOpenReturn<T> => {
  const { data, isLoading, error, refetch } = useAsyncResource<T>({
    enabled: isOpen,
    fetcher,
    errorMessage,
  });

  return { data, loading: isLoading, error, refetch };
};
