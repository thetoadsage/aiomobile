import type { LiveStreams } from '../api/types';
import type { Resource } from '../hooks/useData';
import { visibleTransfers } from '../lib/streams';
import { count, speed } from '../lib/format';

function ThroughputTrend({ streams }: { streams: Resource<LiveStreams> }) {
  // Start fresh after a feed interruption so the line never bridges missing data.
  const recent = streams.samples.slice(-30);
  const samples = recent.filter(sample => sample.segment === recent.at(-1)?.segment);
  const end = samples.at(-1);
  const start = samples[0];
  if (!end || end.at <= start.at) return null;
  const peak = Math.max(1, ...samples.map(sample => sample.value.summary.totalBytesPerSec));
  const points = samples.map(({at,value}) => {
    const x = 160 * (at - start.at) / (end.at - start.at);
    const y = 22 - 20 * value.summary.totalBytesPerSec / peak;
    return `${x},${y}`;
  }).join(' ');
  return <svg className="throughput-trend" aria-hidden="true" viewBox="0 0 160 24" preserveAspectRatio="none">
    <polygon points={`0,24 ${points} 160,24`} fill="currentColor" opacity=".12"/>
    <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
  </svg>;
}

export function LiveActivity({ streams, showAllTransfers = false }: { showAllTransfers?: boolean; streams: Resource<LiveStreams> }) {
  const status = streams.error ? 'Updates unavailable' : streams.data && streams.mode === 'live' ? null
    : streams.data && streams.mode === 'polling' ? 'Periodic updates' : streams.data ? 'Last snapshot' : 'Connecting';
  const delivery = speed(streams.data?.summary.totalBytesPerSec).split(' ');
  const sessions = streams.data && visibleTransfers(streams.data.streams, showAllTransfers).length;
  const readings = [
    { href:'#streams', label: 'Active streams', value: count(sessions) },
    { href:'#history', label: 'Throughput', value: delivery[0], unit: delivery[1] },
  ];
  return <section className="card overview-summary" aria-label="Live activity">
    <dl className="summary-grid">
      {readings.map(reading => <div className="summary-reading" key={reading.label}>
        <dt><a href={reading.href} data-return={reading.href}>{reading.label}</a></dt>
        <dd><strong>{reading.value}</strong>{reading.unit && <small>{reading.unit}</small>}
          {reading.href === '#history' && <ThroughputTrend streams={streams}/>}</dd>
      </div>)}
    </dl>
    {status && <div className="summary-freshness">{status}</div>}
  </section>;
}
