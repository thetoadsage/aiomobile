import { afterEach, describe, expect, it, vi } from 'vitest';
import { request, validSnapshot } from '../src/api/client';
import { createLibraryLoader, loadLibraryCounts } from '../src/api/library';
import { prepareMonitoring } from '../src/api/monitoring';
import { librarySnapshot, mediaSummary, mediaLive, probeAttempts, mediaFiles, systemMetrics, tasksSnapshot, engineLibraryRow, engineStatus } from './monitoring-fixtures';
afterEach(()=>vi.unstubAllGlobals());
describe('read-only dashboard contracts',()=>{
  it.each([
    ['/system',systemMetrics],['/tasks',tasksSnapshot],['/usenet/library?limit=20',librarySnapshot],['/media-info',mediaSummary],['/media-info/live',mediaLive],['/media-info/probes',probeAttempts],['/media-info/files',mediaFiles],
  ])('accepts the inspected %s shape and rejects wrapped SSE', (path,data)=>{
    expect(validSnapshot(path,data)).toBe(true);
    expect(validSnapshot(path,{success:true,data})).toBe(false);
  });
  it('rejects missing or malformed fields before they reach the UI',()=>{
    expect(validSnapshot('/system',{...systemMetrics,memory:{...systemMetrics.memory,rss:null}})).toBe(false);
    expect(validSnapshot('/tasks',{...tasksSnapshot,tasks:[{...tasksSnapshot.tasks[0],lastStatus:'success'}]})).toBe(false);
    expect(validSnapshot('/usenet/library',{...librarySnapshot,entries:[{...librarySnapshot.entries[0],files:[{size:'1024'}]}]})).toBe(false);
    expect(validSnapshot('/media-info',{...mediaSummary,day:{...mediaSummary.day,medianMs:'fast'}})).toBe(false);
    expect(validSnapshot('/media-info/live',{...mediaLive,jobs:[{...mediaLive.jobs[0],stage:'done'}]})).toBe(false);
    expect(validSnapshot('/media-info/files',{...mediaFiles,items:[{...mediaFiles.items[0],info:{...mediaFiles.items[0].info,tracks:[{index:0,type:'audio',channels:'six'}]}}]})).toBe(false);
  });
  it('drops secrets and opaque metadata from library responses before retention', async()=>{
    const entry={...librarySnapshot.entries[0],password:'fixture-password',nzbUrl:'https://example.test/?apikey=fixture-nzb-secret',files:[{...librarySnapshot.entries[0].files[0],layout:{password:'fixture-layout-secret'}}]};
    vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({success:true,data:{total:1,entries:[entry]}}),{status:200})));
    const value=await request('','/usenet/library?limit=20');
    expect(JSON.stringify(value)).not.toMatch(/fixture-password|fixture-nzb-secret|fixture-layout-secret|nzbUrl|layout/);
  });
  it('masks error text and discards release identities from probe jobs and files',()=>{
    expect(JSON.stringify(prepareMonitoring('/tasks',tasksSnapshot))).not.toContain('fixture-task-secret');
    expect(JSON.stringify(prepareMonitoring('/media-info/probes',probeAttempts))).not.toContain('fixture-probe-secret');
    expect(prepareMonitoring('/media-info/live',{...mediaLive,jobs:[{...mediaLive.jobs[0],releaseKey:'unneeded-key'}]})).not.toHaveProperty('jobs.0.releaseKey');
    expect(prepareMonitoring('/media-info/files',{...mediaFiles,items:[{...mediaFiles.items[0],keys:['unneeded-key'],releaseKey:'unneeded-key'}]})).not.toHaveProperty('items.0.keys');
  });
});

describe('nightly Usenet dashboard contracts',()=>{
  const reply = (data:unknown,status=200) => new Response(JSON.stringify({success:status===200,data}),{status});
  it('uses the nightly library states and strips nested credentials',async()=>{
    const fetcher = vi.fn((url:string)=> {
      const params = new URL(url,'https://fixture.test').searchParams;
      const active = params.get('states') === 'active';
      return Promise.resolve(reply({total:active ? 1 : 0,items:active ? [engineLibraryRow] : []}));
    });
    vi.stubGlobal('fetch',fetcher);
    const data = await createLibraryLoader()('','/library?statuses=active&offset=20&q=Test');
    expect(fetcher.mock.calls[0][0]).toBe('/api/v1/dashboard/engine/library?offset=20&q=Test&kind=usenet&states=active');
    expect(data).toMatchObject({engine:true,total:1,entries:[{status:'inspecting',origin:'sabnzbd',fileCount:1,files:[],addedAt:1796306400000}]});
    expect(JSON.stringify(data)).not.toContain('fixture-nzb-password');
    const counts = await loadLibraryCounts('','/library/counts?source=engine');
    expect(counts).toContainEqual({status:'active',total:1});
    expect(counts).toHaveLength(5);
    expect(fetcher.mock.calls.some(([url])=>url.includes('states=ready'))).toBe(true);
  });

  it('falls back on a missing route and keeps authorization failures visible',async()=>{
    const fetcher = vi.fn((url:string) => Promise.resolve(url.includes('/engine/') ? reply(null,404) : reply(librarySnapshot)));
    vi.stubGlobal('fetch',fetcher);
    const load = createLibraryLoader();
    expect(await load('','/library?limit=20')).toEqual(librarySnapshot);
    expect(await load('','/library?limit=20')).toEqual(librarySnapshot);
    expect(fetcher.mock.calls).toHaveLength(3);
    fetcher.mockClear().mockImplementation(()=>Promise.resolve(reply(null,403)));
    await expect(createLibraryLoader()('','/library?limit=20')).rejects.toMatchObject({status:403});
    expect(fetcher.mock.calls).toHaveLength(1);
  });

  it('validates and projects engine status and on-demand files',()=>{
    expect(validSnapshot('/engine/status',engineStatus)).toBe(true);
    expect(validSnapshot('/engine/status',{...engineStatus,disk:{usenet:{cache:-1}}})).toBe(false);
    expect(JSON.stringify(prepareMonitoring('/engine/status',engineStatus))).not.toContain('fixture-private-endpoint');
    expect(validSnapshot('/engine/library',{total:1,items:[{...engineLibraryRow,files:[]}]})).toBe(false);
    const path = '/usenet/library/nightly-release/files';
    const files = [{path:'Episode.mkv',size:1024,layout:{password:'fixture-layout-secret'}}];
    expect(validSnapshot(path,{files})).toBe(true);
    expect(prepareMonitoring(path,{files})).toEqual({files:[{path:'Episode.mkv',size:1024}]});
  });
});
