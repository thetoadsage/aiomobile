import { expect, test } from '@playwright/test';
import { engineLibraryRow } from '../monitoring-fixtures';

test.beforeEach(async ({context}) => { await context.request.get('/fixture/login'); });

test('hidden Overview sections stay dormant through refresh and reactivate on demand',async({page})=>{
  const watched = ['/dashboard/system','/dashboard/logs?','/streams/bandwidth?'];
  const calls:string[]=[];
  page.on('request',request=>{if (watched.some(path=>request.url().includes(path))) calls.push(request.url());});
  await page.addInitScript(()=>localStorage.setItem('aiomobile.preferences',JSON.stringify({
    overview:['system','warnings','bandwidth'].map(id=>({id,visible:false}))
  })));
  await page.goto('/mobile/');
  await expect(page.locator('.topbar .connection')).toHaveText('Live');
  await Promise.all([page.waitForResponse(r=>r.url().includes('/usenet/stats?')),page.getByLabel('Refresh dashboard').click()]);
  expect(calls).toEqual([]);
  await page.getByRole('button',{name:'Customize'}).click();
  await page.getByLabel('Show System').check();
  await expect(page.locator('[data-overview-section="system"]')).toContainText('260 MB');
  expect(calls.every(url=>url.includes('/dashboard/system'))).toBe(true);
});

test('header follows the visible resource through failure, recovery and access denial',async({page})=>{
  let status=503;
  await page.route('**/usenet/stats?*',route=>status ? route.fulfill({status,json:{success:false}}) : route.continue());
  await page.goto('/mobile/');
  const header=page.locator('.topbar .connection');
  await expect(header).toHaveText('Partial');
  await page.goto('/mobile/#indexers');
  await expect(header).toHaveText('Unavailable');
  status=0;
  await page.getByLabel('Refresh dashboard').click();
  await expect(header).toHaveText('Periodic');
  status=503;
  await page.getByLabel('Refresh dashboard').click();
  await expect(header).toHaveText('Stale');
  status=403;
  await page.getByLabel('Refresh dashboard').click();
  await expect(header).toHaveText('Access denied');
  await page.getByRole('link',{name:'Streams',exact:true}).click();
  await expect(header).toHaveText('Live');
});

test('stop confirmation restores focus to its trigger on cancel and Escape',async({page})=>{
  await page.goto('/mobile/#stream/stream-1');
  const stop=page.getByRole('button',{name:'Stop stream',exact:true});
  await stop.click();
  await page.getByRole('button',{name:'Keep streaming'}).click();
  await expect(stop).toBeFocused();
  await stop.click();
  await page.keyboard.press('Escape');
  await expect(stop).toBeFocused();
});

test('Library clamps the last page and coalesces count refreshes during bursts',async({page})=>{
  await page.clock.install();
  await page.addInitScript(()=>{
    const Native=window.EventSource;
    class Feed extends EventTarget {
      onmessage?: (event:MessageEvent)=>void;
      close(){}
      constructor(){
        super();
        Object.assign(window,{notifyLibrary:()=>this.onmessage?.(new MessageEvent('message',{data:'{"type":"change"}'}))});
      }
    }
    function Source(url:string,options?:EventSourceInit){
      return url.includes('/engine/library/stream') ? new Feed() : new Native(url,options);
    }
    Object.assign(Source,{OPEN:1,CONNECTING:0,CLOSED:2});
    Object.defineProperty(window,'EventSource',{value:Source});
  });
  let total=21, counts=0, lists=0;
  await page.route('**/engine/library?*',route=>{
    const params=new URL(route.request().url()).searchParams;
    const offset=Number(params.get('offset'));
    if(params.get('limit')==='1'){
      counts++;
      return route.fulfill({json:{success:true,data:{items:[],total:0}}});
    }
    lists++;
    const items=offset>=total ? [] : [{...engineLibraryRow,name:'Offset '+offset}];
    return route.fulfill({json:{success:true,data:{items,total}}});
  });
  await page.goto('/mobile/#library');
  await expect(page.locator('.library-entry')).toContainText('Offset 0');
  await expect.poll(()=>counts).toBe(5);
  await page.getByRole('button',{name:'Next',exact:true}).click();
  await expect(page.locator('.library-entry')).toContainText('Offset 20');
  total=12;
  for(let i=0;i<4;i++){
    await page.evaluate(()=>{for(let j=0;j<10;j++) (window as unknown as {notifyLibrary:()=>void}).notifyLibrary();});
    await page.clock.fastForward(1050);
    await expect.poll(()=>lists).toBeGreaterThanOrEqual(4+i);
    await expect(page.locator('.library-entry')).toContainText('Offset 0');
  }
  expect(counts).toBe(5);
  await page.clock.fastForward(1100);
  await expect.poll(()=>counts).toBe(10);
  await expect(page.locator('.pagination')).toContainText('1–12 of 12');
});
