import {test,expect} from '@playwright/test';
import {mediaFiles} from '../monitoring-fixtures';
import {liveStreams,history} from '../fixtures';

test.beforeEach(async({context})=>{await context.request.get('/fixture/login');});

test('stream titles use verified tracks across screens and keep original filenames',async({page})=>{
  const stream=liveStreams.streams[0];
  let queries=0;
  await page.route('**/media-info/files?*',route=>{
    const file=new URL(route.request().url()).searchParams.get('q');
    if(file===stream.filename)queries++;
    const source=file===stream.filename ? stream : history[0];
    return route.fulfill({json:{success:true,data:{...mediaFiles,items:[{...mediaFiles.items[0],file:source.filename,size:source.size,nzbName:'The.Expanse.S01E01.Dulcinea.2160p.mkv'}]}}});
  });
  await page.goto('/mobile/');
  const card=page.locator('.stream-card').first();
  await expect(card.locator('h3')).toHaveText('The Expanse');
  await expect(card.locator('.stream-episode')).toHaveText('S01E01 · Dulcinea');
  await expect(card.locator('.stream-specs')).toContainText('TrueHD 5.1');
  await card.click();
  await expect(page.locator('h1')).toHaveText('The Expanse');
  await page.getByText('Connection details').click();
  await expect(page.getByText(stream.filename!,{exact:true})).toBeVisible();
  await page.getByRole('navigation').getByRole('link',{name:'Streams',exact:true}).click();
  await expect(card.locator('.stream-specs')).toContainText('HEVC');
  const first=page.locator('.history-card').first();
  await first.scrollIntoViewIfNeeded();
  await expect(first.locator('.stream-episode')).toHaveText('S01E01 · Dulcinea');
  expect(queries).toBe(1);
});

test('missing media endpoint leaves readable live cards',async({page})=>{
  await page.route('**/media-info/files?*',route=>route.fulfill({status:404,json:{success:false}}));
  await page.goto('/mobile/#streams');
  await expect(page.locator('.stream-card').first().locator('.stream-episode')).toHaveText('S01E01');
  await expect(page.locator('.stream-card').first().locator('.stream-specs')).toHaveText('2160p');
});

test('Usenet lookup sends only the release key and rejects a size mismatch',async({page})=>{
  const hash='a'.repeat(40);
  const stream={...liveStreams.streams[0],targetKey:'usenet:'+hash+':2:private/path'};
  await page.route('**/live/stream',route=>route.abort());
  await page.route('**/streams/live',route=>route.fulfill({json:{success:true,data:{...liveStreams,streams:[stream]}}}));
  const query=page.waitForRequest('**/media-info/files?*');
  await page.route('**/media-info/files?*',route=>route.fulfill({json:{success:true,data:{...mediaFiles,items:[{...mediaFiles.items[0],file:stream.filename,size:stream.size+1}]}}}));
  await page.goto('/mobile/');
  expect(new URL((await query).url()).searchParams.get('q')).toBe('nh1:'+hash);
  await expect(page.locator('.stream-specs')).toHaveText('2160p');
});
