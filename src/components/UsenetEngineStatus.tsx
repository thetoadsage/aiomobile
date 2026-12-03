import type { EngineStatus } from '../api/monitoringTypes';
import { useData } from '../hooks/useData';
import { bytes, count, duration } from '../lib/format';
import type { Settings } from '../lib/settings';
import { Badge, Facts, Section, Status } from './UI';

const stateLabels = { off:'Off', stopped:'Stopped', running:'Running', failed:'Failed' };
const routeLabels = { direct:'Direct', proxy:'Proxy', wireguard:'WireGuard' };

export function UsenetEngineStatus({ settings, loginUrl }: { settings:Settings; loginUrl:string }) {
  const resource = useData<EngineStatus>(settings.baseUrl,'/engine/status',settings.historySeconds,true,false,1,true);
  if (resource.error?.status === 404 || (!resource.data && !resource.error)) return null;
  // The page already handles errors from the same admin session on the live feed.
  if ([401,403].includes(resource.error?.status ?? 0)) return null;
  const data = resource.data;
  const engine = data?.engines.usenet;
  const disk = data?.disk.usenet;
  const info = data?.program.info;
  const tunnel = engine?.route.via === 'wireguard' ? engine.route.live?.tunnel : null;
  const badgeTone = engine?.state === 'running' ? 'online' : engine?.state === 'failed' || engine?.state === 'stopped' ? 'paused' : '';

  return <Section title="Usenet engine" action={engine && <Badge state={badgeTone}>{stateLabels[engine.state]}</Badge>}>
    <Status resource={resource} loginUrl={loginUrl}/>
    {data && engine && <div className="card usenet-capacity">
      <Facts items={[
        ['Engine program',data.program.running ? info?.version || 'Running' : 'Stopped'],
        ['Network route',routeLabels[engine.route.via] + (tunnel ? tunnel.up ? ' · Up' : ' · Down' : '')],
        ['Library releases',count(data.library.usenet.total)],
        ['Active releases',count(data.library.usenet.importing)],
      ]}/>
      {(info || disk) && <details className="secondary-facts"><summary>Runtime &amp; disk usage</summary>
        <Facts items={[
          ...(info ? [['Program uptime',duration(info.uptimeMs)] as [string,string]] : []),
          ...(disk ? [
            ['Article cache',bytes(disk.cache)],
            ['NZB files',bytes(disk.nzbs)],
            ['Rebuilt files',bytes(disk.rebuilt)],
          ] as [string,string][] : []),
        ]}/>
      </details>}
    </div>}
  </Section>;
}
