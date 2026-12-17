import { PageLayout } from '../components/PageLayout';
import { streamSections } from '../lib/overview';
import { useVisitState } from '../hooks/useVisit';
import { memo, useMemo } from 'react';
import type { LiveStreams } from '../api/types';
import type { Resource } from '../hooks/useData';
import { visibleTransfers, type FilePositions } from '../lib/streams';
import type { Settings } from '../lib/settings';
import { Empty, Status } from '../components/UI';
import { StreamList } from '../components/StreamList';
import { StreamHistory } from '../components/StreamHistory';

// Live throughput updates do not change which completed rows should be hidden.
const History = memo(StreamHistory, (before,after) =>
  before.setReveal === after.setReveal && before.settings === after.settings && before.loginUrl === after.loginUrl &&
  before.activeIds.length === after.activeIds.length &&
  before.activeIds.every((id,index) => id === after.activeIds[index]));

export function Streams({ save, positions, resource, loginUrl, open, settings }: { save:(next:Settings)=>void; positions: FilePositions; resource: Resource<LiveStreams>; loginUrl: string; open: (id:string) => void; settings: Settings }) {
  const allStreams = resource.data?.streams;
  const [reveal,setReveal]=useVisitState('streams.reveal',false,String(settings.showAllTransfers));
  const showAll = settings.showAllTransfers || reveal;
  const historySettings = useMemo(()=>({...settings,showAllTransfers:showAll}),[settings,showAll]);
  const larger = allStreams && visibleTransfers(allStreams);
  const hidden = (allStreams?.length ?? 0) - (larger?.length ?? 0);
  const streams = showAll ? allStreams : larger;
  return <PageLayout title="Streams" settings={settings} save={save} field="streamsLayout"
    sections={streamSections} layout={settings.streamsLayout} content={{
    active:
    <section aria-labelledby="active-streams-heading" className="section current-streams">
      <div className="section-heading"><h2 id="active-streams-heading">Active streams</h2></div>
      <Status resource={resource} loginUrl={loginUrl}/>
      {!settings.showAllTransfers && (hidden>0 || reveal) && <div className="transfer-toggle">
        <span>{reveal ? 'Showing all transfers this visit' : hidden+' small transfer'+(hidden===1 ? '' : 's')+' hidden'}</span>
        <button type="button" className="text-button" onClick={()=>setReveal(!reveal)}>{reveal ? 'Hide small transfers' : 'Show this visit'}</button>
      </div>}
      <StreamList positions={positions} streams={streams ?? []} open={open}/>
      {streams && !streams.length && !hidden && <Empty title="No active streams"/>}
    </section>,
    history: <History setReveal={setReveal} settings={historySettings} loginUrl={loginUrl} activeIds={allStreams?.map(stream => stream.id) ?? []}/>
  }}/>;
}
