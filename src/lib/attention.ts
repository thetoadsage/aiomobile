import type { ProviderPoolInfo, UsenetStatsOverview } from '../api/types';
import { providerHealth } from './health';
export interface AttentionItem { id: string; title: string; details: string; href: string; signals: Record<string,number> }
export function collectAttention(providers: ProviderPoolInfo[], stats?: UsenetStatsOverview): AttentionItem[] {
  const items: AttentionItem[] = [];
  for (const provider of providers) {
    const stat = stats?.providers.find(row => row.id === provider.id);
    const warnings = providerHealth(provider, stat).warnings;
    if (warnings.length) items.push({ id: `provider:${provider.id}`, title: provider.name || stat?.name || provider.id, details: warnings.join(' · '), href: `#provider/${encodeURIComponent(provider.id)}`, signals:Object.fromEntries(warnings.map(warning=>[warning,1])) });
  }
  for (const indexer of stats?.indexers ?? []) {
    const problems: string[] = [];
    if (indexer.failed > 0) problems.push(`${indexer.failed.toLocaleString()} failed import${indexer.failed === 1 ? '' : 's'}`);
    if (indexer.fetchAuth > 0) problems.push(`${indexer.fetchAuth.toLocaleString()} auth failure${indexer.fetchAuth === 1 ? '' : 's'}`);
    if (indexer.fetchLimited > 0) problems.push(`${indexer.fetchLimited.toLocaleString()} rate limited`);
    if (problems.length) items.push({ id: `indexer:${indexer.indexer}`, title: indexer.indexer, details: `${problems.join(' · ')} · last 24h`, href: `#indexers/${encodeURIComponent(indexer.indexer)}`, signals:Object.fromEntries(Object.entries({failed:indexer.failed,auth:indexer.fetchAuth,limited:indexer.fetchLimited,lastError:indexer.lastError?.atMs ?? 0}).filter(([,value])=>value>0)) });
  }
  return items.sort((a,b)=>priority(a)-priority(b));
}

function priority(item: AttentionItem) {
  const flags = item.signals;
  if (flags['Authentication failed']) return 0;
  if (flags['Circuit breaker active'] || flags['Connection attempts failing']) return 1;
  if (flags['No available connections · fetches queued'] || flags['Provider throttled']) return 2;
  return flags.auth ? 3 : 4;
}

export function attentionSummary(items: AttentionItem[]) {
  const providers = items.filter(item=>item.id.startsWith('provider:')).length;
  const indexers = items.length - providers;
  const failed = items.reduce((total,item)=>total+(item.signals.failed ?? 0),0);
  const urgent = items.some(item=>priority(item)===0) ? 'Authentication failed'
    : items.some(item=>priority(item)===1) ? 'Connection failure'
    : items.some(item=>item.signals['No available connections · fetches queued']) ? 'Fetches waiting'
    : items.some(item=>item.signals.auth) ? 'Indexer auth failures'
    : failed ? failed.toLocaleString()+' failed import'+(failed===1 ? '' : 's')+' in 24h'
    : items.some(item=>item.signals.limited) ? 'Rate limited' : '';
  return [
    providers && (providers+' provider'+(providers===1 ? '' : 's')),
    indexers && (indexers+' indexer'+(indexers===1 ? '' : 's')),
    urgent
  ].filter(Boolean).join(' · ');
}
