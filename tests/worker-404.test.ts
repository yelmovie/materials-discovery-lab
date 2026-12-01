// G6: a missing file gets a real 404; other paths still open the app shell; existing files pass through.
import {describe,expect,it} from 'vitest';
// @ts-expect-error plain JS worker module without types
import {respond} from '../worker/media-range.js';

const files:Record<string,string>={'/':'<html>app</html>','/assets/a.webp':'img'};
const assets={fetch:async(r:Request)=>{const p=new URL(r.url).pathname;return p in files?new Response(files[p],{status:200,headers:{'Content-Type':p==='/'?'text/html':'image/webp'}}):new Response('',{status:404});}};
const get=(p:string)=>respond(new Request('https://x.test'+p),assets) as Promise<Response>;

describe('worker fallback',()=>{
 it('404 for a missing file, app shell for a missing page, files unchanged',async()=>{
  expect((await get('/assets/nope.webp')).status).toBe(404);
  const page=await get('/some/page');expect(page.status).toBe(200);expect(await page.text()).toContain('app');
  expect(await (await get('/assets/a.webp')).text()).toBe('img');
 });
});
