/**
 * Polling hook for real-time updates without WebSockets.
 * 
 * TODO: AWS — This polls GET /notifications/poll?since=ISO_DATE
 * to fetch new notifications every 30-60 seconds.
 */
import { useEffect, useRef } from 'react';

export function usePolling(
  fetchFn: () => Promise<void>,
  intervalMs: number = 30000,
  enabled: boolean = true
) {
  const savedFn = useRef(fetchFn);
  savedFn.current = fetchFn;

  useEffect(() => {
    if (!enabled) return;

    // Initial fetch
    savedFn.current();

    const id = setInterval(() => savedFn.current(), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, enabled]);
}
