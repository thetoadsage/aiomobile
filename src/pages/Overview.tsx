import type { ReactNode } from 'react';
import type { BandwidthOverview, LiveStats, LiveStreams, UsenetStatsOverview } from '../api/types';
import type { Resource } from '../hooks/useData';
import { bytes } from '../lib/format';
import { providerHealth } from '../lib/health';
import { Section, Empty, Status } from '../components/UI';
import { Chart } from '../components/Chart';
import { Icon } from '../components/Icon';
import { Attention } from '../components/Attention';
import { PageLayout } from '../components/PageLayout';
import { overviewSections, type OverviewSectionId } from '../lib/overview';
import type { Settings } from '../lib/settings';
import { SystemCard, RecentWarnings } from '../components/InstanceHealth';
import type { SystemMetrics } from '../api/monitoringTypes';
import type { LogSnapshot } from '../api/logTypes';
import { StreamList } from '../components/StreamList';
import { visibleTransfers, type FilePositions } from '../lib/streams';
import { LiveActivity } from '../components/LiveActivity';
import { ServerVersion } from '../components/ServerVersion';

export function Overview({ positions, system, warnings, streams, usenet, bandwidth, loginUrl, open, navigate, stats, settings, save }: { positions: FilePositions; system:Resource<SystemMetrics>; warnings:Resource<LogSnapshot>; streams: Resource<LiveStreams>; usenet: Resource<LiveStats>; bandwidth: Resource<BandwidthOverview>; loginUrl: string; open: (id: string) => void; navigate: () => void; stats: Resource<UsenetStatsOverview>; settings: Settings; save: (settings: Settings) => void }) {
  const visibleStreams = visibleTransfers(streams.data?.streams ?? [], settings.showAllTransfers);
  const providers = usenet.data?.pool.providers ?? [];
  const health = providers.map(p => providerHealth(p, stats.data?.providers.find(row => row.id === p.id)));
  const active = health.filter(p => p.state === 'active').length;
  const idle = health.filter(p => p.state === 'idle').length;
  const disabled = providers.length - active - idle;
  const issues = health.filter(p => p.warnings.length > 0).length;
  const sections: Record<OverviewSectionId, ReactNode> = {
    version: <ServerVersion base={settings.baseUrl} loginUrl={loginUrl}/>,
    system: <SystemCard resource={system} loginUrl={loginUrl}/>,
    warnings: <RecentWarnings resource={warnings} loginUrl={loginUrl}/>,
    streams: <Section title="Active streams" action={<button className="text-button" onClick={navigate}>View all <Icon name="arrow" size={16}/></button>}>
        <StreamList positions={positions} streams={visibleStreams.slice(0, 3)} open={open}/>
        {streams.data && !visibleStreams.length && <Empty title="All quiet here">{settings.showAllTransfers ? 'Active playback will appear here as soon as it starts.' : 'Streams appear after 64 KB transferred. Enable Show all transfers under More → Settings to include smaller requests.'}</Empty>}
      </Section>,
    providers: <Section title="Usenet health" action={<a className="text-button" href="#usenet">Providers <Icon name="arrow" size={16}/></a>}>
          <Status resource={usenet} loginUrl={loginUrl}/>
          <div className="card health-summary"><div className={`health-symbol ${issues ? 'orange' : 'green'}`}><Icon name="usenet" size={22}/></div><div><strong>{providers.length ? `${active} active · ${idle} idle${disabled ? ` · ${disabled} disabled` : ''}` : usenet.data ? 'No providers configured' : 'Waiting for providers'}</strong><p className={issues ? 'orange' : ''}>{issues ? `${issues} provider${issues === 1 ? '' : 's'} need attention` : providers.length ? active ? 'Providers are handling current activity.' : idle ? 'Providers idle · no fetches queued.' : 'No enabled providers.' : 'Provider connections appear once configured in AIOStreams.'}</p></div></div>
        </Section>,
    bandwidth: <Section title="Bandwidth" action={<a className="text-button" href="#history">History <Icon name="arrow" size={16}/></a>}>
          <div className="card chart-card"><div className="bandwidth-heading"><strong>{bytes(bandwidth.data?.periodTotal)}</strong><small>{bandwidth.data?.periodMode === 'monthly' ? 'Current accounting period' : 'Last 30 days'}{bandwidth.data?.globalLimit ? ` · of ${bytes(bandwidth.data.globalLimit)}` : ''}</small></div><Status resource={bandwidth} loginUrl={loginUrl}/><Chart historical gapMs={bandwidth.data?.bucketMs && bandwidth.data.bucketMs * 1.5} points={bandwidth.data?.series.map(p => ({at: p.bucketMs, value: p.bytes})) ?? []} label="Data served"/></div>
        </Section>,
  };
  return <PageLayout title="Overview" intro={<p>Your instance, at a glance</p>} settings={settings} save={save}
    field="overview" sections={overviewSections} layout={settings.overview} content={sections}>
    <Status resource={streams} loginUrl={loginUrl}/>
    <Attention usenet={usenet} stats={stats} loginUrl={loginUrl} base={settings.baseUrl}/>
    <LiveActivity streams={streams} showAllTransfers={settings.showAllTransfers}/>
  </PageLayout>;
}
