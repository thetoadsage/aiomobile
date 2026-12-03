import { libraryLabels, type loadLibraryCounts } from '../api/library';
import type { LibraryFilter } from '../api/monitoringTypes';
import type { Resource } from '../hooks/useData';
import { count } from '../lib/format';
import { Status } from './UI';

export function LibraryStatusStrip({ resource, loginUrl, selected, select }: {
  resource: Resource<Awaited<ReturnType<typeof loadLibraryCounts>>>;
  loginUrl: string;
  selected: string;
  select: (status: LibraryFilter | '') => void;
}) {
  const groups = resource.data;
  const total = groups?.reduce((sum, group) => sum + group.total, 0) ?? 0;
  return <section className="card chart-card library-status-strip" aria-labelledby="library-status-heading">
    <div className="library-status-heading">
      <h2 id="library-status-heading">Release availability</h2>
      {groups && <span className="muted">{count(total)} releases</span>}
    </div>
    <Status resource={resource} loginUrl={loginUrl}/>
    {groups && <>
      {total > 0 && <div className="library-status-bar" aria-hidden="true" data-filtered={!!selected}>
        {groups.filter(group => group.total > 0).map(group => <span key={group.status} data-status={group.status} data-selected={group.status === selected} style={{ flexGrow: group.total }} onClick={() => select(group.status)}/>)}
      </div>}
      <div className="library-status-filters" role="group" aria-label="Filter releases by status">
        <button type="button" aria-pressed={!selected} onClick={() => select('')}>All statuses</button>
        {groups.map(group => <button type="button" key={group.status} data-status={group.status} aria-pressed={group.status === selected} onClick={() => select(group.status)}>
          <i aria-hidden="true"/>{libraryLabels[group.status]} <strong>{count(group.total)}</strong>
        </button>)}
      </div>
      <p className="caption">Counts cover the whole library.</p>
    </>}
  </section>;
}
