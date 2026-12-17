import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, request, validSnapshot, endpoint } from '../api/client';
import { useFeedStatus } from './useConnection';
import { prepareMonitoring } from '../api/monitoring';
import { diagnose, diagnosticSource } from '../lib/diagnostics';
export interface Sample<T> { segment: number; at: number; value: T }
export interface Resource<T> { data?: T; error?: ApiError; updatedAt?: number; loading: boolean; refreshing?: boolean; mode: 'connecting' | 'live' | 'polling' | 'disconnected' | 'background'; samples: Sample<T>[]; refresh: () => void }
export function useData<T>(base: string, path: string, seconds: number, enabled = true, live = false, points = 1, stopOn404 = false, load: typeof request<T> = request): Resource<T> {
  const [state, setState] = useState<Omit<Resource<T>, 'refresh'>>({ loading: true, mode: 'connecting', samples: [] });
  useFeedStatus(path,enabled,live,state);
  const refreshAction = useRef<() => void>(() => {});
  const refresh = useCallback(() => refreshAction.current(), []);
  useEffect(() => {
    const controller = new AbortController();
    let source: EventSource | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let inFlight: AbortController | undefined;
    let authenticated = true;
    let fallbackActive = false;
    let lastSample = 0;
    let segment = 0;
    const interrupt = () => { segment++; lastSample = 0; };
    let lastFrame = 0;
    let seedAt: number | undefined;
    let frameSequence = 0;
    let connectingAt = 0;
    const channel = diagnosticSource(path);
    const available = () => enabled && !controller.signal.aborted && !document.hidden && navigator.onLine && authenticated;
    setState({ loading: enabled, mode: 'connecting', samples: [] });
    const update = (incoming: T, mode: Resource<T>['mode']) => {
      if (controller.signal.aborted) return;
      const data = prepareMonitoring(path, incoming) as T;
      const at = Date.now();
      const sample = points > 1 && (!lastSample || at - lastSample >= 2000)
        ? { at, value: data, segment } : undefined;
      if (sample) lastSample = at;
      setState(previous => ({ data, loading: false, mode, updatedAt: at, samples: sample ? [...previous.samples, sample].slice(-points) : previous.samples }));
    };
    const poll = async () => {
      if (!available() || inFlight) return;
      clearTimeout(timer);
      const attempt = new AbortController();
      inFlight = attempt;
      setState(previous=>({...previous,refreshing:true}));
      const frameAtStart = frameSequence;
      try {
        const data = await load(base, path, attempt.signal);
        if (!attempt.signal.aborted && available() && frameSequence === frameAtStart) {
          if (!lastFrame) seedAt = Date.now();
          update(data, !live || source?.readyState === EventSource.OPEN ? 'live' : fallbackActive ? 'polling' : 'connecting');
        }
      } catch (error) {
        if (!attempt.signal.aborted && !(error instanceof DOMException && error.name === 'AbortError') && (frameSequence === frameAtStart || error instanceof ApiError && [401,403].includes(error.status))) {
          seedAt = undefined;
          interrupt();
          const apiError = error instanceof ApiError ? error : new ApiError('Unable to update monitoring data.');
          authenticated = ![401,403].includes(apiError.status) && !(stopOn404 && apiError.status===404);
          diagnose([401,403].includes(apiError.status) ? 'Authentication failure' : 'API response failure', channel, apiError.status);
          if (!authenticated) { source?.close(); source = undefined; clearTimeout(retry); }
          setState(previous => ({ ...previous, loading: false, error: apiError, mode: 'disconnected' }));
        }
      } finally {
        // An aborted background request must not clear a newer foreground poll.
        if (inFlight === attempt) {
          inFlight = undefined;
          if (!controller.signal.aborted) setState(previous=>previous.refreshing ? {...previous,refreshing:false} : previous);
          if (available() && (!live || !source || source.readyState !== EventSource.OPEN)) timer = setTimeout(() => void poll(), seconds * 1000);
        }
      }
    };
    const fallback = (invalid = false) => {
      if (!available()) return;
      source?.close(); source = undefined;
      if (!fallbackActive && lastFrame) interrupt();
      fallbackActive = true;
      diagnose(invalid ? 'Live frame rejected' : 'SSE disconnected', channel);
      diagnose('REST fallback entered', channel);
      setState(previous => ({ ...previous, mode: 'polling' }));
      clearTimeout(timer);
      // A failed initial SSE handshake can arrive just after the REST seed.
      // Keep its normal deadline instead of immediately fetching it again.
      const remaining = !lastFrame && seedAt !== undefined ? seedAt + seconds * 1000 - Date.now() : 0;
      if (remaining > 0 && !inFlight) timer = setTimeout(() => void poll(), remaining);
      else void poll();
      clearTimeout(retry); retry = setTimeout(connect, 60000);
    };
    const connect = () => {
      if (!live || !available()) return;
      source?.close();
      connectingAt = Date.now();
      source = new EventSource(endpoint(base, `${path}/stream`), { withCredentials: true });
      source.onmessage = event => {
        if (!available()) return;
        try {
          const data: unknown = JSON.parse(event.data);
          if (!validSnapshot(path, data)) throw new Error('Incompatible SSE frame');
          if (!lastFrame || stateMode !== 'live') diagnose('SSE connected', channel);
          stateMode = 'live';
          fallbackActive = false;
          clearTimeout(timer); clearTimeout(retry);
          frameSequence++;
          lastFrame = Date.now();
          update(data as T, 'live');
        } catch { stateMode = 'polling'; fallback(true); }
      };
      source.onerror = () => { stateMode = 'polling'; fallback(); };
    };
    let stateMode: Resource<T>['mode'] = 'connecting';
    const resume = () => {
      clearTimeout(timer); clearTimeout(retry);
      source?.close(); source = undefined;
      interrupt();
      seedAt = undefined;
      lastFrame = 0; stateMode = 'connecting';fallbackActive=false;
      if (!available()) {
        inFlight?.abort();
        inFlight = undefined;
        setState(previous => ({ ...previous, loading: false, refreshing:false, mode: document.hidden ? 'background' : 'disconnected' }));
      } else { void poll(); connect(); }
    };
    const manualRefresh = () => {
      if (!enabled || controller.signal.aborted) return;
      const wasUnauthorized = !authenticated;
      authenticated = true;
      void poll();
      if (wasUnauthorized) connect();
    };
    refreshAction.current = manualRefresh;
    // Streams are change-only SSE. Heartbeat comments do not trigger onmessage,
    // so an OPEN socket with an unchanged snapshot must remain live.
    const watchdog = enabled && live ? setInterval(() => {
      if (available() && source && source.readyState === EventSource.CONNECTING && Date.now() - connectingAt > 30000) { stateMode = 'polling'; fallback(); }
    }, 5000) : undefined;
    if (enabled) {
      resume();
      document.addEventListener('visibilitychange', resume);
      window.addEventListener('online', resume); window.addEventListener('offline', resume);
      window.addEventListener('aiomobile:refresh', manualRefresh);
    }
    return () => {
      controller.abort(); inFlight?.abort(); source?.close(); clearTimeout(timer); clearTimeout(retry); clearInterval(watchdog);
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('online', resume); window.removeEventListener('offline', resume);
      window.removeEventListener('aiomobile:refresh', manualRefresh);
      refreshAction.current = () => {};
    };
  }, [base, path, seconds, enabled, live, points, stopOn404, load]);
  return useMemo(() => ({ ...state, refresh }), [state, refresh]);
}
