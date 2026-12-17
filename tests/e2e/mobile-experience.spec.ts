import { expect, test, type Page } from '@playwright/test';
import { history, liveStreams } from '../fixtures';

test.beforeEach(async({context})=>{await context.request.get('/fixture/login');});
const tab=(page:Page,name:string)=>page.getByRole('navigation').getByRole('link',{name,exact:true}).click();

for (const standalone of [false,true]) {
  test('stream filters, paging, scroll and return focus survive navigation, standalone='+standalone,async({page})=>{
    if(standalone) await page.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}));
    await page.goto('/mobile/#streams');
    const search=page.getByLabel('Search filename');
    await search.fill('Episode');
    await page.getByLabel('Sort history').selectOption('oldest');
    await expect(page.locator('.history-card h3').first()).toHaveText('Episode.25.mkv');
    await page.getByRole('button',{name:'Next',exact:true}).click();
    await expect(page.locator('.history-card h3').first()).toHaveText('Episode.5.mkv');
    const top=()=>page.evaluate(()=>document.querySelector('.standalone-app .app-scroll')?.scrollTop ?? window.scrollY);
    await page.evaluate(()=>(document.querySelector('.standalone-app .app-scroll') ?? window).scrollTo(0,1050));
    await expect.poll(top).toBe(1050);
    await tab(page,'Usenet');
    await expect(page.locator('h1')).toHaveText('Usenet');
    await expect.poll(top).toBe(0);
    await tab(page,'Streams');
    await expect(search).toHaveValue('Episode');
    await expect(page.getByLabel('Sort history')).toHaveValue('oldest');
    await expect(page.locator('.history-card h3').first()).toHaveText('Episode.5.mkv');
    await expect.poll(top).toBe(1050);
    const card=page.locator('.stream-card').first();
    await card.click();
    await expect(page).toHaveURL(/#stream\/stream-1$/);
    await page.getByRole('button',{name:'Back',exact:true}).click();
    await expect(card).toBeFocused();
    await expect(page.locator('.history-card h3').first()).toHaveText('Episode.5.mkv');
    await page.goForward();
    await expect(page).toHaveURL(/#stream\/stream-1$/);
    await tab(page,'Logs');
    await expect(page.locator('h1')).toHaveText('Logs');
    await page.goBack();
    await expect(page).toHaveURL(/#stream\/stream-1$/);
    await page.getByRole('button',{name:'Back',exact:true}).click();
    await expect(page).toHaveURL(/#streams$/);
    await page.reload();
    await expect(search).toHaveValue('');
    await expect(page.locator('.history-card h3').first()).toHaveText('Episode.1.mkv');
  });
}

test('live activity links lead to the matching screens and alerts summarize unresolved sources',async({page})=>{
  await page.goto('/mobile/');
  await expect(page.locator('.attention-summary')).toContainText('1 indexer');
  for(const [name,route] of [['Throughput','history'],['Active streams','streams']]){
    await page.locator('.summary-grid').getByRole('link',{name}).click();
    await expect.poll(()=>page.evaluate(()=>location.hash)).toBe('#'+route);
    await tab(page,'Overview');
  }
});

test('a warning opens exact level and module filters, with quick switching and advanced controls',async({page})=>{
  await page.goto('/mobile/');
  await page.locator('.warning-row').first().click();
  await expect(page).toHaveURL(/#logs$/);
  const severity=page.getByLabel('Quick severity');
  const module=page.getByLabel('Quick module');
  await page.setViewportSize({width:320,height:740});
  for(const picker of [severity,module]) {
    expect((await picker.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await expect(severity.locator('option:checked')).toHaveText('fatal');
  await expect(module.locator('option:checked')).toHaveText('nntp');
  await expect(page.locator('.log-row').first()).toContainText('fatal');
  await severity.selectOption('warnings');
  await module.selectOption('all');
  await expect(page.locator('.log-row')).toHaveCount(15);
  await severity.selectOption('errors');
  await expect(page.locator('.log-row')).toHaveCount(10);
  await tab(page,'Overview');
  await tab(page,'Logs');
  await expect(severity).toHaveValue('errors');
  await page.getByRole('button',{name:/Log filters/}).click();
  await expect(page.getByRole('dialog').getByLabel('error',{exact:true})).toBeChecked();
  await expect(page.getByRole('dialog').getByLabel('warn',{exact:true})).not.toBeChecked();
  expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain('nntp');
});

test('temporary small transfers affect Streams only and expire on reload',async({page})=>{
  await page.route('**/streams/live/stream',route=>route.abort());
  await page.route('**/streams/live',route=>route.fulfill({json:{success:true,data:{...liveStreams,streams:[{...liveStreams.streams[0],bytesServed:100}]}}}));
  await page.goto('/mobile/#streams');
  await expect(page.locator('.stream-card')).toHaveCount(0);
  await page.getByRole('button',{name:'Show this visit'}).click();
  await expect(page.locator('.stream-card')).toHaveCount(1);
  await expect(page.locator('.pagination')).toContainText('1–20 of 25');
  await tab(page,'Overview');
  await expect(page.locator('.summary-reading strong').first()).toHaveText('0');
  await tab(page,'Streams');
  await expect(page.locator('.stream-card')).toHaveCount(1);
  await page.getByRole('button',{name:'Hide small transfers'}).click();
  await expect(page.locator('.stream-card')).toHaveCount(0);
  await page.getByRole('button',{name:'Show this visit'}).click();
  await page.reload();
  await expect(page.locator('.transfer-toggle')).toContainText('1 small transfer hidden');
  expect(await page.evaluate(()=>localStorage.getItem('aiomobile.preferences'))).toBeNull();
});

test('live throughput follows new samples while recorded buckets remain inspectable',async({page})=>{
  await page.goto('/mobile/#usenet');
  const live=page.locator('.chart').first();
  const graph=live.getByRole('img');
  await expect(graph).toBeVisible({timeout:10000});
  await graph.click({position:{x:15,y:30}});
  await expect(live.getByRole('slider')).toHaveCount(0);
  await expect(live.locator('.recorded-guide')).toHaveCount(0);

  const chart=page.locator('.recorded-chart').first();
  const svg=chart.getByRole('img');
  const slider=chart.getByRole('slider');
  await expect(slider).toBeVisible({timeout:10000});
  await svg.scrollIntoViewIfNeeded();
  const box=(await svg.boundingBox())!;
  await page.mouse.move(box.x+box.width*.94,box.y+box.height/2);
  await page.mouse.down();
  const end=Number(await slider.inputValue());
  await page.mouse.move(box.x+box.width*.05,box.y+box.height/2,{steps:6});
  await page.mouse.up();
  expect(Number(await slider.inputValue())).toBeLessThan(end);
  await slider.press('ArrowRight');
  await expect(slider).toHaveValue('1');
});

test('history-only small transfers can be shown without changing saved preferences',async({page})=>{
  await page.route('**/streams/history?*',route=>route.fulfill({json:{success:true,data:{
    entries:[{...history[0],bytesServed:12}],total:1
  }}}));
  await page.goto('/mobile/#streams');
  await expect(page.locator('.history-card')).toHaveCount(0);
  await page.getByRole('button',{name:'Include small transfers this visit'}).click();
  await expect(page.locator('.history-card')).toHaveCount(1);
  await expect(page.locator('#stream-history-heading')).toBeFocused();
  await page.getByRole('button',{name:'Hide small transfers'}).click();
  await expect(page.locator('.history-card')).toHaveCount(0);
});

test('Library keeps search and page through tab switches without requesting data in the background',async({page})=>{
  await page.goto('/mobile/#library');
  const search=page.getByLabel('Search library');
  await search.fill('release');
  await expect(page.locator('.pagination')).toContainText('1–20 of 23');
  await page.getByRole('button',{name:'Next',exact:true}).click();
  await expect(page.locator('.pagination')).toContainText('21–');
  await tab(page,'More');
  await expect(page.locator('h1')).toHaveText('More');
  const requests:string[]=[];
  page.on('request',r=>requests.push(r.url()));
  await Promise.all([page.waitForResponse(r=>r.url().endsWith('/streams/live')),page.getByLabel('Refresh dashboard').click()]);
  expect(requests.some(url=>url.includes('library?'))).toBe(false);
  await page.getByRole('button',{name:/Usenet Library/}).click();
  await expect(search).toHaveValue('release');
  await expect(page.locator('.pagination')).toContainText('21–');
  await expect(page.locator('.library-entry').first()).toBeVisible();
  expect(requests.filter(url=>url.includes('library?') && url.includes('limit=20')).every(url=>url.includes('offset=20') && url.includes('q=release'))).toBeTruthy();
});

test('Streams and Usenet layouts persist and reset independently', async ({page}) => {
  await page.setViewportSize({width:320,height:700});
  const customize = page.getByRole('button',{name:'Customize'});
  const reset = page.getByRole('button',{name:'Restore default layout'});
  const headings = page.locator('main section > .section-heading > h2');
  await page.goto('/mobile/#streams');
  await customize.click();
  await page.getByRole('button',{name:'Pin Stream history'}).click();
  await expect(headings.first()).toHaveText('Stream history');
  await page.getByLabel('Show Active streams').uncheck();
  await page.getByLabel('Show Stream history').uncheck();
  await expect(page.getByText(/All sections are hidden/)).toBeVisible();
  await page.getByLabel('Show Stream history').check();
  await tab(page,'Usenet');
  await customize.click();
  await page.getByLabel('Show Live metrics').uncheck();
  await page.getByRole('button',{name:'Move Live connections up'}).click();
  await page.getByRole('button',{name:'Move Live connections up'}).click();
  expect(await page.locator('main').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  await page.reload();
  await expect(headings.first()).toHaveText('Live connections');
  await expect(page.locator('.usenet-metrics')).toHaveCount(0);
  await customize.click();
  await reset.click();
  await expect(page.locator('.usenet-metrics')).toBeVisible();
  await expect(headings.first()).toHaveText('Live throughput');
  await tab(page,'Streams');
  await expect(page.locator('.pinned-section')).toBeVisible();
  await expect(page.locator('.current-streams')).toHaveCount(0);
  await customize.click();
  await reset.click();
  await expect(headings.first()).toHaveText('Active streams');
});
