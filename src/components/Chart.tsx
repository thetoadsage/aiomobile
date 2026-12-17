import { chartPointer } from '../lib/chartPointer';
import { useId, useState } from 'react';
import { bytes, speed, count } from '../lib/format';
export interface ChartPoint { segment?: number; at: number; value: number }
export function Chart({ points, label, rate = false, color = 'blue', unit = 'bytes', historical = false, gapMs }: { points: ChartPoint[]; label: string; rate?: boolean; color?: 'blue' | 'green'; unit?: 'bytes' | 'count'; historical?: boolean; gapMs?: number }) {
  const id = useId().replace(/:/g,'');
  const [selection,select]=useState<number>();
  const data = points.filter(p => Number.isFinite(p.value) && Number.isFinite(p.at)).slice().sort((a,b) => a.at-b.at);
  const peak = Math.max(0, ...data.map(p => Math.max(0,p.value)));
  const max = peak ? 2 ** Math.ceil(Math.log2(peak)) : 1;
  const minTime = data[0]?.at ?? 0;
  const span = Math.max(1, (data.at(-1)?.at ?? 0)-minTime);
  const x = (point:ChartPoint) => 12+(point.at-minTime)/span*516;
  const y = (point:ChartPoint) => 112-Math.max(0,point.value)/max*96;
  const coords = data.map(p => `${x(p)},${y(p)}`);
  // Pin the reading by timestamp while the live sample window rolls forward.
  const index = data.findIndex(point=>point.at===selection);
  const selected = data[index];
  const current = selected ?? data.at(-1);
  const inspect = (position:number) => {
    const nearest = data.reduce((best,p)=>Math.abs(x(p)-position)<Math.abs(x(best)-position) ? p : best);
    select(nearest.at);
  };
  const groups: string[][] = [];
  coords.forEach((coordinate,index) => {
    if (!index || data[index].segment !== data[index-1].segment || (gapMs && data[index].at-data[index-1].at > gapMs)) groups.push([]);
    groups.at(-1)!.push(coordinate);
  });
  const format = unit === 'count' ? count : rate ? speed : bytes;
  const time = (at: number) => new Date(at).toLocaleString(undefined, span < 86400000 ? {hour:'2-digit',minute:'2-digit',...(span < 300000 ? {second:'2-digit'} : {})} : {month:'short',day:'numeric'});
  const reading = current && new Date(current.at).toLocaleString(undefined,{
    ...(historical || span>=86400000 ? {month:'short',day:'numeric'} as const : {}),
    hour:'numeric',minute:'2-digit',second:historical ? undefined : '2-digit'
  })+' · '+format(current.value);
  return <div className={`chart ${color}`}>
    <div className="chart-scale"><span>{data.length ? format(peak ? max : 0) : '—'}</span><span>{label}</span></div>
    {data.length > 1 && peak===0 ? <div className="chart-wait">{unit === 'count' ? 'No recorded events in this window' : rate ? 'No throughput in these samples' : 'No usage in this window'}</div> : data.length > 1 ?
      <svg {...chartPointer(inspect)} viewBox="0 0 540 128" role="img" aria-label={`${label}, ${data.length} ${historical ? 'recorded buckets' : 'samples'}. Latest ${format(data.at(-1)?.value)}`}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="currentColor" stopOpacity=".22"/><stop offset="100%" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
        {[16,48,80,112].map(y => <line key={y} x1="12" x2="528" y1={y} y2={y} stroke="currentColor" strokeOpacity=".1" strokeDasharray="3 5"/>)}
        {groups.map((group,index) => <g key={index}>
          {group.length > 1 && <><path d={`M${group.join(' L')} L${group.at(-1)!.split(',')[0]},112 L${group[0].split(',')[0]},112 Z`} fill={`url(#${id})`}/><polyline points={group.join(' ')} stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinejoin="round"/></>}
          <circle cx={group.at(-1)?.split(',')[0]} cy={group.at(-1)?.split(',')[1]} r="3.5" fill="currentColor"/>
        </g>)}
        {selected && <g aria-hidden="true">
          <line className="recorded-guide" x1={x(selected)} x2={x(selected)} y1="8" y2="116"/>
          <rect x={x(selected)-6} y={y(selected)-6} width="12" height="12" rx="6" fill="currentColor" stroke="var(--card)" strokeWidth="2"/>
        </g>}
      </svg> : <div className="chart-wait">{data.length ? historical ? `One recorded bucket · ${format(data[0].value)}` : 'Collecting live samples…' : historical ? 'No recorded buckets in this window' : 'No usage samples in this window'}</div>}
    {!historical && groups.length > 1 && <small>Monitoring interrupted · gaps show missing readings</small>}
    <div className="chart-axis"><span>{data.length ? time(minTime) : '—'}</span><span>{data.length > 1 ? time(data.at(-1)!.at) : '—'}</span></div>
    {data.length>1 && peak>0 && <div className="chart-inspection">
      <div className="sample-control"><span>Drag to inspect</span><input type="range" min="0" max={data.length-1} value={selected ? index : data.length-1}
        aria-label={'Inspect '+label} aria-valuetext={reading} onChange={event=>select(data[Number(event.target.value)].at)}/></div>
      {selected && <div className="sample-value"><span>{reading}</span>
        <button className="text-button" onClick={()=>select(undefined)}>{historical ? 'Reset' : 'Latest'}</button>
      </div>}
    </div>}
  </div>;
}
