import React, { createContext, useCallback, useContext, useMemo } from 'react';

import { useAsyncResource } from '../hooks/useAsyncResource';
import { apiService } from '../lib/api';

/**
 * How often to re-check for new log entries while the app is open.
 *
 * The backend's unread endpoint stops scanning at the read watermark, so
 * this poll is cheap; five minutes is about the resolution that is useful
 * for an indicator nobody is watching continuously.
 */
const POLL_INTERVAL_MS = 5 * 60 * 1000;

interface LogUnreadContextValue {
  /** Entries newer than the watermark at or above LOG_NOTIFY_LEVEL. */
  unreadCount: number;
  /** Advances the server-side watermark and clears the indicator. */
  markRead: () => Promise<void>;
}

const LogUnreadContext = createContext<LogUnreadContextValue>({
  unreadCount: 0,
  markRead: async () => {},
});

/**
 * Tracks how many unread backend log entries are waiting, so the settings
 * menu can show an indicator.
 *
 * The watermark lives on the server (not in browser storage), so the
 * indicator agrees across devices.
 */
export const LogUnreadProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  // Non-critical: a failed poll keeps the last known count rather than
  // surfacing an error for something nobody explicitly asked for.
  const { data, setData } = useAsyncResource({
    fetcher: () => apiService.getUnreadLogsCount(),
    errorMessage: 'Failed to fetch unread log count.',
    pollIntervalMs: POLL_INTERVAL_MS,
  });
  const unreadCount = data?.count ?? 0;

  const markRead = useCallback(async (): Promise<void> => {
    try {
      await apiService.markLogsRead();
      setData(previous => previous && { ...previous, count: 0 });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Failed to mark logs as read:', error);
    }
  }, [setData]);

  const value = useMemo(
    () => ({ unreadCount, markRead }),
    [unreadCount, markRead],
  );

  return (
    <LogUnreadContext.Provider value={value}>
      {children}
    </LogUnreadContext.Provider>
  );
};

export const useLogUnread = () => useContext(LogUnreadContext);
