import { useVisitState } from '../hooks/useVisit';
import { useEffect, useMemo, useState } from 'react';
import { createLibraryLoader, libraryFilters, libraryLabels, loadLibraryCounts } from '../api/library';
import type { LibraryEntry, LibraryFile, LibraryFilter, LibrarySnapshot } from '../api/monitoringTypes';
import { useData } from '../hooks/useData';
import { useLibraryEvents } from '../hooks/useLibraryEvents';
import type { Settings } from '../lib/settings';
import { bytes, count, date, duration } from '../lib/format';
import { Status, Empty, Badge, Facts } from '../components/UI';
import { Pagination } from '../components/Pagination';
import { LibraryStatusStrip } from '../components/LibraryStatusStrip';

const origin = {playback:'Playback',dashboard:'Dashboard',sabnzbd:'Download client'};
const libraryDate = (value: string | number) => date(typeof value === 'number' ? value : Date.parse(value));

export function Library({ settings, loginUrl }: { settings:Settings; loginUrl:string }) {
  const [search,setSearch] = useVisitState('library.search','');
  const [filter,setFilter] = useVisitState<{q:string;status:LibraryFilter | ''}>('library.filter',{q:'',status:''});
  const [offset,setOffset] = useVisitState('library.offset',0);
  const [engine,setEngine] = useVisitState<boolean|undefined>('library.engine',undefined);
  const load = useMemo(() => {
    const loader = createLibraryLoader();
    return async (base: string, path: string, signal?: AbortSignal) => {
      const data = await loader(base,path,signal);
      if (!signal?.aborted) setEngine(data.engine === true);
      return data;
    };
  },[setEngine]);
  const selectStatus = (status: LibraryFilter | '') => {
    setFilter(value => ({...value,status}));
    setOffset(0);
  };
  useEffect(() => {
    if (search.trim()===filter.q) return;
    const timer = setTimeout(() => {
      setFilter(value => ({...value,q:search.trim()}));
      setOffset(0);
    },500);
    return () => clearTimeout(timer);
  },[search,filter.q,setFilter,setOffset]);

  const filters = libraryFilters(engine === true);
  const status = filter.status && filters.includes(filter.status) ? filter.status
    : engine && (filter.status === 'inspecting' || filter.status === 'streaming') ? 'active' : '';
  const params = new URLSearchParams({limit:'20',offset:String(offset),sort:'activity',dir:'desc'});
  if (filter.q) params.set('q',filter.q);
  if (status) params.set('statuses',status);
  const resource = useData<LibrarySnapshot>(settings.baseUrl,`/library?${params}`,settings.historySeconds,true,false,1,true,load);
  const total = resource.data?.total;
  useEffect(() => {
    if (total !== undefined && offset > 0 && offset >= total) {
      setOffset(Math.max(0, Math.floor((total - 1) / 20) * 20));
    }
  },[offset,total,setOffset]);
  const counts = useData(settings.baseUrl,`/library/counts?source=${engine ? 'engine' : 'legacy'}`,Math.max(120,settings.historySeconds),engine !== undefined,false,1,true,loadLibraryCounts);
  const authError = [401,403].includes(resource.error?.status ?? 0);
  const countsAuthError = [401,403].includes(counts.error?.status ?? 0);
  useLibraryEvents(settings.baseUrl,engine === true && !authError && !countsAuthError,resource.refresh,counts.refresh);

  return <>
    <div className="intro"><h1>Usenet library</h1><p>Imported releases, file availability, and rechecks.</p></div>
    {engine !== undefined && !resource.error && <LibraryStatusStrip resource={counts} loginUrl={loginUrl} selected={status} select={selectStatus}/>}
    <div className="filters">
      <label>Search library<input value={search} onChange={event => setSearch(event.target.value)} placeholder="Release name…"/></label>
      <label>Library status<select aria-label="Library status" value={status} onChange={event => selectStatus(event.target.value as LibraryFilter | '')}>
        <option value="">All statuses</option>
        {filters.map(value => <option key={value} value={value}>{libraryLabels[value]}</option>)}
      </select></label>
    </div>
    <Status resource={resource} loginUrl={loginUrl}/>
    <div className="stack">
      {resource.data?.entries.map(entry => <Release key={entry.nzbHash} entry={entry} settings={settings} loginUrl={loginUrl}/>)}
      {resource.data && !resource.data.entries.length && <Empty title="No matching releases">Try another search or status. Releases appear after AIOStreams imports them.</Empty>}
    </div>
    <Pagination offset={offset} total={resource.data?.total ?? 0} busy={resource.loading || !!resource.refreshing} change={setOffset}/>
    <p className="caption">Statuses reflect release availability.</p>
  </>;
}

function Release({ entry, settings, loginUrl }: { entry:LibraryEntry; settings:Settings; loginUrl:string }) {
  const [expanded,setExpanded] = useState(false);
  const fileCount = entry.fileCount ?? entry.files.length;
  const badge = entry.status === 'failed' ? 'auth_failed' : entry.status === 'degraded' ? 'paused'
    : entry.status === 'available' || entry.status === 'streaming' ? 'online' : '';
  return <article className="card library-entry">
    <div className="library-heading">
      <h2>{entry.name || 'Unnamed release'}</h2>
      <Badge state={badge}>{libraryLabels[entry.status]}</Badge>
      {entry.blocked && <Badge state="paused">Blocked</Badge>}
      {entry.protected && <Badge>Protected</Badge>}
    </div>
    <p>{entry.size === undefined ? 'Size unknown' : bytes(entry.size)} · {count(fileCount)} {fileCount === 1 ? 'file' : 'files'} · {origin[entry.origin]}</p>
    {entry.failReason && <p className="orange">{entry.failReason}</p>}
    <details className="secondary-facts" onToggle={event => setExpanded(event.currentTarget.open)}>
      <summary>Release details &amp; files</summary>
      <Facts items={[
        ['Owner',entry.owner || '—'],
        ['Added',libraryDate(entry.addedAt)],
        ['Last used',libraryDate(entry.lastUsedAt)],
        ['Import time',entry.importMs === undefined ? '—' : duration(entry.importMs)],
        ['Failure count',count(entry.failCount)],
        ['Last recheck',date(entry.lastCheckedAt)],
        ['Next recheck',entry.nextCheckAt ? date(entry.nextCheckAt) : 'Not scheduled'],
        ['Completed rechecks',count(entry.checkCount)],
        ...(entry.probedFiles === undefined || entry.probeableFiles === undefined ? [] : [
          ['Files with media info',`${entry.probedFiles} / ${entry.probeableFiles}`] as [string,string],
        ]),
      ]}/>
      {expanded && (entry.fileCount && entry.files.length === 0
        ? <EngineFiles key={entry.fileCount} entry={entry} settings={settings} loginUrl={loginUrl}/>
        : <FileList files={entry.files}/>)}
    </details>
  </article>;
}

function EngineFiles({ entry, settings, loginUrl }: { entry:LibraryEntry; settings:Settings; loginUrl:string }) {
  const resource = useData<{files:LibraryFile[]}>(settings.baseUrl,`/usenet/library/${encodeURIComponent(entry.nzbHash)}/files`,settings.historySeconds,true,false,1,true);
  return <><Status resource={resource} loginUrl={loginUrl}/>{resource.data && <FileList files={resource.data.files}/>}</>;
}

function FileList({ files }: { files:LibraryFile[] }) {
  if (!files.length) return <p>No file list available.</p>;
  return <>
    <ul className="library-files">{files.slice(0,100).map((file,index) =>
      <li key={index}><strong>{file.path || file.name || 'Unnamed file'}</strong>
        <small>{bytes(file.size)}{file.category ? ` · ${file.category}` : ''}{file.streamable ? ' · Streamable' : ''}</small>
      </li>
    )}</ul>
    {files.length > 100 && <p className="caption">Showing the first 100 files.</p>}
  </>;
}
