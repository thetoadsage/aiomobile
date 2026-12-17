import { useLayoutEffect, useState, type RefObject } from 'react';
import type { Visit } from './useVisit';

function route() { const requested=location.hash.slice(1) || 'overview'; const value=requested==='stream-settings' ? 'settings' : requested; return /^(overview|streams|usenet|logs|history|more|settings|library|media-info|background-tasks|addons|indexers|indexers\/[^/]+|stream\/[^/]+|provider\/[^/]+)$/.test(value) ? value : 'overview'; }
export const go = (value:string) => { location.hash = value; };

function parent(page:string) {
  if (page.startsWith('stream/')) return 'streams';
  if (page.startsWith('provider/')) return 'usenet';
  if (page.startsWith('indexers/')) return 'indexers';
  return 'more';
}

// Only remember known internal parents in history, never queries or payloads.
function originFor(page:string, previous?:string) {
  if (previous === parent(page)) return previous;
  if (previous === 'overview' && (page.includes('/') || page==='history')) return previous;
  if (page==='library' && previous==='usenet') return previous;
}

export function useNavigation(visit:Visit, standalone:boolean, area:RefObject<HTMLDivElement|null>) {
  const [{page,origin},setRoute] = useState<{page:string;origin?:string}>(()=>({page:route()}));
  useLayoutEffect(()=>{
    const previous = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    history.replaceState({...history.state,mobile:{origin:undefined}},'');
    return ()=>{history.scrollRestoration=previous;};
  },[]);
  useLayoutEffect(()=>{
    const scroll = standalone && area.current ? area.current : window;
    let focus: string | undefined;
    const capture = (event: MouseEvent) => {
      focus = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-return]')?.dataset.return : undefined;
    };
    const change = () => {
      const next = route();
      if (page === next) return;
      if (!page.includes('/')) {
        visit.positions.set(page,{top:scroll instanceof Window ? scroll.scrollY : scroll.scrollTop,focus});
      }
      // Hash entries start without state. On Back/Forward reuse their original
      // parent instead of treating the screen we just left as the parent.
      const saved = history.state?.mobile;
      const from = saved ? saved.origin : originFor(next,page);
      if (!saved) history.replaceState({mobile:{origin:from}},'');
      setRoute({page:next,origin:from});
    };
    document.addEventListener('click',capture,true);
    window.addEventListener('hashchange',change);
    const saved = visit.positions.get(page);
    scroll.scrollTo(0,saved?.top ?? 0);
    // REST lists may arrive after the initial layout. Stop restoring as soon
    // as the user takes control or the requested position becomes reachable.
    const observer = new ResizeObserver(()=>{
      const target = saved?.focus && Array.from(document.querySelectorAll<HTMLElement>('[data-return]'))
        .find(el=>el.dataset.return===saved.focus);
      if (target) target.focus({preventScroll:true});
      scroll.scrollTo(0,saved?.top ?? 0);
      const top = scroll instanceof Window ? scroll.scrollY : scroll.scrollTop;
      if ((!saved?.focus || target) && Math.abs(top-(saved?.top ?? 0))<2) observer.disconnect();
    });
    const main=document.getElementById('main');
    if (saved && main && (saved.top || saved.focus)) observer.observe(main);
    const stop=()=>observer.disconnect();
    const timeout=setTimeout(stop,12000);
    const actions=['pointerdown','touchstart','wheel','keydown'];
    actions.forEach(name=>document.addEventListener(name,stop,true));
    return ()=>{
      clearTimeout(timeout);
      stop();
      actions.forEach(name=>document.removeEventListener(name,stop,true));
      document.removeEventListener('click',capture,true);
      window.removeEventListener('hashchange',change);
    };
  },[page,visit,standalone,area]);
  return {page,origin,back:()=>origin ? history.back() : location.replace('#'+parent(page))};
}
