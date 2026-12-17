export const overviewSections = [
  { id: 'streams', title: 'Active streams' },
  { id: 'providers', title: 'Usenet health' },
  { id: 'bandwidth', title: 'Bandwidth' },
  { id: 'system', title: 'System' },
  { id: 'warnings', title: 'Recent warnings' },
  { id: 'version', title: 'AIOStreams version' },
] as const;
export type OverviewSectionId = typeof overviewSections[number]['id'];
export const streamSections = [
  { id: 'active', title: 'Active streams' },
  { id: 'history', title: 'Stream history' },
] as const;
export const usenetSections = [
  { id: 'metrics', title: 'Live metrics' },
  { id: 'throughput', title: 'Live throughput' },
  { id: 'engine', title: 'Usenet engine' },
  { id: 'connections', title: 'Live connections' },
  { id: 'capacity', title: 'Capacity & cache' },
  { id: 'activity', title: 'Recorded activity' },
] as const;

export type Sections<T extends string> = readonly {id:T; title:string}[];
export interface Preference<T extends string> { id:T; pinned:boolean; visible:boolean }
export type OverviewSectionPreference = Preference<OverviewSectionId>;
export function normalizeLayout<T extends string>(sections: Sections<T>, value?: unknown): Preference<T>[] {
  const defaults = sections.map(({id}) => ({id, pinned:false, visible:true}));
  if (!Array.isArray(value)) return defaults;
  const result: Preference<T>[] = [];
  for (const entry of value) {
    if (entry && sections.some(section => section.id === entry.id) && !result.some(section => section.id === entry.id)) result.push({ id: entry.id, pinned: entry.pinned === true, visible: entry.visible !== false });
  }
  return [...result, ...defaults.filter(section => !result.some(saved => saved.id === section.id))];
}
export const defaultOverview = () => normalizeLayout(overviewSections);
export const normalizeOverview = (value:unknown) => normalizeLayout(overviewSections,value);

export function orderedSections<T extends string>(layout: Preference<T>[]) {
  return [...layout.filter(section => section.pinned), ...layout.filter(section => !section.pinned)];
}
export function moveSection<T extends string>(layout: Preference<T>[], id: T, direction: -1 | 1) {
  const next = orderedSections(layout);
  const index = next.findIndex(section => section.id === id);
  if (index < 0 || !next[index].visible) return next;
  let target = index + direction;
  while (next[target] && !next[target].visible) target += direction;
  if (!next[target] || next[index].pinned !== next[target].pinned) return next;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
