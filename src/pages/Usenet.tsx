import { PageLayout } from '../components/PageLayout';
import { usenetSections } from '../lib/overview';
import type { LiveStats, UsenetStatsOverview, UsenetWindow } from '../api/types';
import type { Resource } from '../hooks/useData';
import { speed, count, percent, bytes } from '../lib/format';
import { Badge, Metric, Section, Status, Facts } from '../components/UI';
import { Chart } from '../components/Chart';
import { Icon } from '../components/Icon';
import { UsenetHistory } from '../components/UsenetHistory';
import { ProviderConnections } from '../components/ProviderConnections';
import { UsenetEngineStatus } from '../components/UsenetEngineStatus';
import type { Settings } from '../lib/settings';
import { usenetWindowLabel } from '../lib/usage';
export function Usenet({ save, settings, resource, stats, window, changeWindow, loginUrl, open }: { save:(next:Settings)=>void; settings:Settings; resource:Resource<LiveStats>; stats:Resource<UsenetStatsOverview>; window:UsenetWindow; changeWindow:(window:UsenetWindow)=>void; loginUrl:string; open:(id:string)=>void }) {
  const live = resource.data?.live;
  const pool = resource.data?.pool;
  const cache = resource.data?.cache;
  const historicalProviders = stats.data?.providers.filter(row => row.removed || (pool && !resource.error && !pool.providers.some(provider => provider.id === row.id))) ?? [];
  return <PageLayout title="Usenet" intro={<><p>Throughput, capacity, and provider health.</p><a className="text-button" href="#library">Browse library →</a></>}
    settings={settings} save={save} field="usenetLayout" sections={usenetSections} layout={settings.usenetLayout}
    content={{
      metrics: <><div className="metrics usenet-metrics"><Metric label="Current speed" value={speed(live?.currentBytesPerSec)} icon="download" tone="green"/><Metric label="Peak speed" value={speed(live?.peakBytesPerSec)} icon="activity"/><Metric label="Articles / min" value={count(live?.articlesLastMinute)} icon="indexers"/><Metric label="Errors / min" value={count(live?.errorsLastMinute)} icon="activity" tone={live?.errorsLastMinute ? 'orange' : 'green'}/></div>{live && !live.activeStreams && !live.currentBytesPerSec && <p className="caption">No Usenet activity · waiting for playback.</p>}</>,
      throughput: <Section title="Live throughput" action={<span className="muted">{count(live?.activeStreams)} active {live?.activeStreams===1 ? 'stream' : 'streams'}</span>}><div className="card chart-card"><Chart points={resource.samples.map(s => ({segment:s.segment,at:s.at,value:s.value.live.currentBytesPerSec}))} label="Provider throughput" rate color="green"/><div className="chart-footer">{bytes(live?.bytesLastMinute)} fetched in the last minute</div></div></Section>,
      engine: <UsenetEngineStatus settings={settings} loginUrl={loginUrl}/>,
      connections: <ProviderConnections resource={resource} stats={stats.data} open={open}/>,
      capacity: <Section title="Capacity & cache"><div className="card usenet-capacity"><Facts items={[
    ['Fetches on the wire',count(pool?.globalDownloadsOnWire)],['Download capacity',pool && Number.isFinite(pool.globalDownloadsInUse) && Number.isFinite(pool.globalDownloadMax) ? `${count(pool.globalDownloadsInUse)} / ${pool.globalDownloadMax ? count(pool.globalDownloadMax) : 'Unlimited'}` : '—'],['Waiting for capacity',count(pool?.globalDownloadsWaiting)],['Segment cache hit rate',cache && cache.hits+cache.misses>0 ? percent(cache.hitRate) : cache ? 'No requests yet' : '—'],['Disk cache size',bytes(cache?.diskBytes)],
  ]}/><details className="secondary-facts"><summary>Cache details</summary><Facts items={[
    ['Cache hits',count(cache?.hits)],['Cache misses',count(cache?.misses)],['Disk cache entries',count(cache?.diskCount)],['Disk cache hits',count(cache?.diskHits)],
  ]}/></details></div></Section>,
      activity: <><UsenetHistory stats={stats} window={window} change={changeWindow} loginUrl={loginUrl}/>{historicalProviders.length > 0 && <Section title="Recorded provider history"><div className="stack">{historicalProviders.map(row => <button className="card provider-card" data-return={row.id} key={row.id} onClick={()=>open(row.id)}><div className="provider-heading"><div><h3>{row.name || row.host || row.id}</h3><Badge>{row.removed ? 'Removed provider' : 'Not in live pool'}</Badge></div><Icon name="arrow" size={18}/></div><p>{bytes(row.bytes)} fetched · {count(row.errors)} errors · {usenetWindowLabel(window).toLowerCase()}</p></button>)}</div><p className="caption">Recorded activity remains after a provider leaves the pool. It does not indicate current provider health.</p></Section>}</>
    }}>
    <Status resource={resource} loginUrl={loginUrl}/>
  </PageLayout>;
}
