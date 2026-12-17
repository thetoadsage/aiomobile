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
  for(const [name,route] of [['To clients','history'],['From Usenet','usenet'],['Active streams','streams']]){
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

test('drag to inspect actual throughput and recorded buckets with keyboard support',async({page})=>{
  await page.goto('/mobile/#usenet');
  const live=page.locator('.chart').first();
  const recorded=page.locator('.recorded-chart').first();
  for(const chart of [live,recorded]){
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
    if(chart===live){
      await expect(live.locator('.chart-inspection')).toContainText('MB/s');
      await live.getByRole('button',{name:'Latest'}).click();
      await expect(live.locator('.chart-inspection')).toContainText('Drag to inspect');
    }
  }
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
