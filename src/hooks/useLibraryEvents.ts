import { useEffect } from 'react';
import { endpoint } from '../api/client';

export function useLibraryEvents(base: string, enabled: boolean, refreshList: () => void, refreshCounts: () => void) {
  useEffect(() => {
    if (!enabled) return;
    let source: EventSource | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const scheduleRefresh = () => {
      timer ??= setTimeout(() => {
        timer = undefined;
        refreshList();
        refreshCounts();
      },1000);
    };
    const reconnect = () => {
      source?.close();
      clearTimeout(timer);
      timer = undefined;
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
      clearTimeout(timer);
      document.removeEventListener('visibilitychange',reconnect);
      window.removeEventListener('online',reconnect);
      window.removeEventListener('offline',reconnect);
    };
  },[base,enabled,refreshList,refreshCounts]);
}
