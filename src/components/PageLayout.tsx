import { useState, Fragment, type ReactNode } from 'react';
import { normalizeLayout, moveSection, orderedSections, type Sections, type Preference } from '../lib/overview';
import { saveSettings, type Settings } from '../lib/settings';

export interface LayoutProps { settings: Settings; save: (next:Settings)=>void }

export function PageLayout<T extends string>({title, intro, settings, save, field, sections, layout, content, children}: LayoutProps & {
  title:string; intro?:ReactNode; field:'overview'|'streamsLayout'|'usenetLayout';
  sections:Sections<T>; layout:Preference<T>[]; content:Record<T,ReactNode>; children?:ReactNode;
}) {
  const [customizing, setCustomizing] = useState(false);
  const [status,setStatus] = useState<'saved'|'error'>();
  const change = (nextLayout:Preference<T>[]) => {
    try {
      const next = {...settings, [field]:nextLayout};
      saveSettings(next);
      save(next);
      setStatus('saved');
    } catch { setStatus('error'); }
  };
  const shown = orderedSections(layout).filter(section => section.visible);
  const items = shown.map(({id,pinned}) => {
    const item = <>{pinned && <span className="pinned-section">Pinned section</span>}{content[id]}</>;
    return field === 'overview'
      ? <div key={id} data-overview-section={id} className={`overview-section ${id === 'streams' ? 'overview-streams' : ''} ${id === 'system' || id === 'warnings' ? 'compact-overview-section' : ''}`}>{item}</div>
      : <Fragment key={id}>{item}</Fragment>;
  });
  return <>
    <div className="intro overview-intro"><div><h1>{title}</h1>{intro}</div>
      <button className="text-button" aria-expanded={customizing} aria-controls="overview-customizer" onClick={() => {setStatus(undefined);setCustomizing(!customizing);}}>{customizing ? 'Done' : 'Customize'}</button>
    </div>
    {customizing && <>
      <Customizer title={title} sections={sections} layout={layout} change={change}/>
      {status==='saved' && <p role="status" className="caption">{title} layout saved.</p>}
      {status==='error' && <p role="alert" className="red">Could not save the layout. Check your browser storage settings and try again.</p>}
    </>}
    {children}
    {!shown.length && <p className="notice">All sections are hidden. Choose Customize to add them back.</p>}
    {field==='overview' ? <div className="overview-content">{items}</div> : items}
  </>;
}

function Customizer<T extends string>({title, sections, layout, change}: {
  title:string; sections:Sections<T>; layout:Preference<T>[]; change:(layout:Preference<T>[])=>void;
}) {
  const ordered = orderedSections(layout);
  const shown = ordered.filter(section => section.visible);
  return <div className="card overview-customizer" id="overview-customizer"><h2>{title === 'Overview' ? 'Make it your overview' : title + ' layout'}</h2><p className="caption">Select sections to show or add back. Pinned sections come first; reorder within each group. Changes save on this device.</p><ul>{ordered.map(section => {
    const title = sections.find(item => item.id === section.id)!.title;
    const index = shown.findIndex(item => item.id === section.id);
    return <li key={section.id}><label className="overview-visibility"><input type="checkbox" aria-label={`Show ${title}`} checked={section.visible} onChange={event => change(layout.map(item => item.id === section.id ? { ...item, visible: event.target.checked } : item))}/><span><strong>{title}</strong><small>{section.visible ? 'Shown' : 'Hidden'}</small></span></label><div><button type="button" aria-label={`Pin ${title}`} aria-pressed={section.pinned} disabled={!section.visible} onClick={() => change(layout.map(item => item.id === section.id ? { ...item, pinned: !item.pinned } : item))}>{section.pinned ? 'Pinned' : 'Pin'}</button><button type="button" aria-label={`Move ${title} up`} disabled={!section.visible || index === 0 || shown[index - 1].pinned !== section.pinned} onClick={() => change(moveSection(layout, section.id, -1))}>↑</button><button type="button" aria-label={`Move ${title} down`} disabled={!section.visible || index === shown.length - 1 || shown[index + 1].pinned !== section.pinned} onClick={() => change(moveSection(layout, section.id, 1))}>↓</button></div></li>;
  })}</ul><button type="button" className="text-button" onClick={() => change(normalizeLayout(sections))}>Restore default layout</button></div>;
}
