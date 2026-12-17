import { useEffect } from 'react';
import { endpoint } from '../api/client';

export function useLibraryEvents(base: string, enabled: boolean, refreshList: () => void, refreshCounts: () => void) {
  useEffect(() => {
    if (!enabled) return;
    let source: EventSource | undefined;
    let listTimer: ReturnType<typeof setTimeout> | undefined;
    let countsTimer: ReturnType<typeof setTimeout> | undefined;
    const scheduleRefresh = () => {
      listTimer ??= setTimeout(() => {
        listTimer = undefined;
        refreshList();
      },1000);
      // A count refresh fans out to five requests. Bound it during imports.
      countsTimer ??= setTimeout(() => {
        countsTimer = undefined;
        refreshCounts();
      },5000);
    };
    const reconnect = () => {
      source?.close();
      clearTimeout(listTimer);
      clearTimeout(countsTimer);
      listTimer = countsTimer = undefined;
      if (document.hidden || !navigator.onLine) return;
      source = new EventSource(endpoint(base,'/engine/library/stream'),{withCredentials:true});
      let opened = false;
      let disconnected = false;
      source.onopen = () => {
        if (opened || disconnected) scheduleRefresh();
        opened = true;
      };
      source.onerror = () => { disconnected = true; };
      source.onmessage = event => {
        try {
          if (JSON.parse(event.data)?.type === 'change') scheduleRefresh();
        } catch { /* Ignore unrelated or malformed notifications. */ }
      };
    };
    reconnect();
    document.addEventListener('visibilitychange',reconnect);
    window.addEventListener('online',reconnect);
    window.addEventListener('offline',reconnect);
    return () => {
      source?.close();
      clearTimeout(listTimer);
      clearTimeout(countsTimer);
      document.removeEventListener('visibilitychange',reconnect);
      window.removeEventListener('online',reconnect);
      window.removeEventListener('offline',reconnect);
    };
  },[base,enabled,refreshList,refreshCounts]);
}
