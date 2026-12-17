import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { requestIfSupported } from '../api/client';
import type { MediaFile, MediaPage } from '../api/monitoringTypes';
import { basename, describeStream, matchMedia } from '../lib/streamMedia';

type Lookup = (query:string, name:string, size:number, signal:AbortSignal)=>Promise<MediaFile | undefined>;

// Bound the work when a history page scrolls into view. Cache only matched records
// and misses, in memory for this dashboard instance.
function createLookup(base:string): Lookup {
  const cache = new Map<string,{expires:number; file?:MediaFile}>();
  let resumeAt = 0;
  const slots = [Promise.resolve(),Promise.resolve()];
  return (query,name,size,signal) => {
    const key = JSON.stringify([query,name,size]);
    const slot = slots.shift()!;
    const result = slot.then(async () => {
      if (signal.aborted || document.hidden) return;
      const cached = cache.get(key);
      if (cached && cached.expires > Date.now()) return cached.file;
      if (Date.now() < resumeAt) return;
      try {
        const params = new URLSearchParams({limit:query===name ? '20' : '100',offset:'0',q:query});
        const page = await requestIfSupported<MediaPage<MediaFile>>(base,'/media-info/files?'+params,signal);
        if (!page) { resumeAt=Infinity; return; }
        const file = matchMedia(page,name,size);
        if (cache.size >= 100) cache.delete(cache.keys().next().value!);
        cache.set(key,{file,expires:Date.now()+(file ? 300000 : 60000)});
        return file;
      } catch {
        if (!signal.aborted) resumeAt=Date.now()+60000;
      }
    });
    slots.push(result.then(()=>{}));
    return result;
  };
}
const MediaContext = createContext<Lookup | null>(null);
export function StreamMediaProvider({base,children}:{base:string; children:ReactNode}) {
  const lookup = useMemo(()=>createLookup(base),[base]);
  return <MediaContext.Provider value={lookup}>{children}</MediaContext.Provider>;
}

export function StreamName({stream,detail=false}:{stream:{filename?:string;size:number;targetKey:string};detail?:boolean}) {
  const {filename,size}=stream;
  const name=basename(filename || '');
  // Only send the NZB hash, never the full target key or inner path.
  const hash=/^usenet:([a-f0-9]{40}):/i.exec(stream.targetKey)?.[1];
  const query=hash ? 'nh1:'+hash.toLowerCase() : name;
  const lookup=useContext(MediaContext);
  const heading=useRef<HTMLHeadingElement>(null);
  const [match,setMatch]=useState<MediaFile>();
  useEffect(()=>{
    const node=heading.current;
    if (!lookup || !node || !name || name.length>255 || !size || /[?#]/.test(name) || filename?.includes('://')) return;
    const controller=new AbortController();
    const observer=new IntersectionObserver(entries=>{
      if (!entries.some(entry=>entry.isIntersecting)) return;
      observer.disconnect();
      void lookup(query,name,size,controller.signal).then(file=>{
        if (!controller.signal.aborted) setMatch(file);
      });
    });
    observer.observe(node);
    return ()=>{observer.disconnect();controller.abort();};
  },[filename,name,size,lookup,query]);
  const media=match && basename(match.file)===name && match.size===size ? match : undefined;
  const {title,episode,specs}=describeStream(filename,media);
  const Heading=detail ? 'h1' : 'h3';
  return <>
    <Heading ref={heading} className={detail ? 'filename' : undefined} title={filename}>{title}</Heading>
    {episode && <div className="stream-episode">{episode}</div>}
    {specs && <div className="stream-specs">{specs}</div>}
  </>;
}
