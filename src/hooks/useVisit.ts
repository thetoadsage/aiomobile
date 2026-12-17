import { createContext, useContext, useLayoutEffect, useState } from 'react';
import type { LogQuery } from '../api/logTypes';

type Saved = { value: unknown; scope?: string };
export class Visit {
  constructor(readonly instance: string) {}
  controls = new Map<string,Saved>();
  positions = new Map<string,{top:number; focus?:string}>();

  filterLogs(filters: LogQuery) {
    this.controls.set('logs.filters',{value:filters});
    this.controls.set('logs.search',{value:filters.q ?? ''});
    this.positions.delete('logs');
  }
}

export const VisitContext = createContext<Visit | null>(null);

// Retain only controls. Remounting a screen always starts a fresh request.
export function useVisitState<T>(key: string, initial: T, scope?: string) {
  const visit = useContext(VisitContext);
  const [value,setValue] = useState<T>(() => {
    const saved = visit?.controls.get(key);
    return saved && saved.scope === scope ? saved.value as T : initial;
  });
  useLayoutEffect(()=>{
    visit?.controls.set(key,{value,scope});
  },[visit,key,scope,value]);
  return [value,setValue] as const;
}
