import { createContext, useCallback, useContext, useLayoutEffect, useState } from 'react';
import type { Resource } from './useData';

type Feed = {
  path: string;
  mode: Resource<unknown>['mode'];
  live: boolean;
  status?: number;
  received: boolean;
};
type Report = (key: symbol, feed?: Feed) => void;
export const ConnectionContext = createContext<Report | null>(null);

// Publish transitions only. Never send payloads or individual frames to the shell.
export function useFeedStatus(path: string, enabled: boolean, live: boolean, state: Omit<Resource<unknown>,'refresh'>) {
  const report = useContext(ConnectionContext);
  const endpoint = path.split('?',1)[0];
  // Engine status is an optional enhancement on older servers.
  const optionalMissing = path === '/engine/status' && state.error?.status === 404;
  const mode = state.mode;
  const status = state.error?.status;
  const received = state.updatedAt !== undefined;
  useLayoutEffect(() => {
    if (!enabled || !report || optionalMissing) return;
    const key = Symbol();
    report(key,{path:endpoint,mode,status,live,received});
    return () => report(key);
  },[report,enabled,endpoint,mode,status,live,received,optionalMissing]);
}

function relevant(page: string, path: string) {
  // The two chart feeds stay mounted between tabs to preserve visit history.
  if (['overview','settings','more'].includes(page)) return true;
  if (path === '/streams/live') return page === 'streams' || page.startsWith('stream/');
  if (path === '/usenet/live') return page === 'usenet' || page.startsWith('provider/');
  return true;
}

export function connectionLabel(page: string, feeds: Feed[]) {
  const current = feeds.filter(feed => relevant(page,feed.path));
  if (current.some(feed => feed.status === 401)) return 'Sign in required';
  if (current.some(feed => feed.status === 403)) return 'Access denied';
  const failed = current.filter(feed => feed.mode === 'disconnected' || feed.status !== undefined);
  if (failed.length) {
    if (failed.length < current.length) return 'Partial';
    return failed.some(feed => feed.received) ? 'Stale' : 'Unavailable';
  }
  if (current.some(feed => feed.mode === 'polling')) return 'REST fallback';
  if (!current.length || current.some(feed => feed.mode !== 'live')) return 'Connecting';
  return current.some(feed => feed.live) ? 'Live' : 'Periodic';
}

export function useConnection(page: string) {
  const [feeds,setFeeds] = useState(() => new Map<symbol,Feed>());
  const report = useCallback<Report>((key,feed) => {
    setFeeds(previous => {
      const next = new Map(previous);
      if (feed) next.set(key,feed);
      else next.delete(key);
      return next;
    });
  },[]);
  return {report, label:connectionLabel(page,[...feeds.values()])};
}
