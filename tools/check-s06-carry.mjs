// S06 주문 제작 「고체일까, 액체일까?」(CarryMission) 검사: 한 번에 한 재료, 옮겨 보기 → 모양 고르기 → 고체·액체 고르기 → 한눈에 정리 → 전달.
// 실행: PLAYWRIGHT_MODULE_PATH=<playwright 모듈 경로> QA_OUTPUT=<스크린샷 폴더> node tools/check-s06-carry.mjs http://127.0.0.1:5433
import {createRequire} from 'node:module';import {createServer} from 'vite';import {mkdirSync,writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const BASE=process.argv[2]||'http://127.0.0.1:5433',KEY='material-workshop-mission.student.v1',OUT=process.env.QA_OUTPUT||'.tmp/s06-carry';mkdirSync(OUT,{recursive:true});
if(!['localhost','127.0.0.1'].includes(new URL(BASE).hostname))throw Error('local dev server only');
const vite=await createServer({server:{middlewareMode:true},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'});
const m=await vite.ssrLoadModule('/src/domain/model.ts'),maker=await vite.ssrLoadModule('/src/domain/maker.ts');await vite.close();
const order=maker.makerOrders.find(o=>o.screen==='S06');
// 탐구(물·모래)는 끝냈고 주문 제작만 남은 학생.
function fixture(reduced){
 const s=m.demoSave(m.freshSave().settings);s.origin='student';s.settings={...s.settings,muted:true,reducedMotion:reduced};
 s.observations=s.observations.map(o=>({...o,origin:'student'}));s.evidence=s.evidence.slice(0,2).map(e=>({...e,origin:'student'}));
 s.completedScreens=['S01','S02','S03','S04','S05'];s.lastRoute='S06';s.lastPhase='activity';s.resumeActivity='S06';s.deliveries={};s.makerDrafts={};s.challengeResults=[];
 s.predictions={...s.predictions,S06:'same',liquidConclusion:'same',sandConclusion:'solid'};return s;
}
const check=(v,msg)=>{if(!v)throw Error(msg);};
const saved=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
const report={status:'running',realTablet:false,browser:'isolated system Chrome (headless, muted)',runs:[]};
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
try{
 for(const [width,height,reduced] of [[1280,800,false],[1024,768,false],[915,412,false],[1280,800,true]]){
  const tag=width+'x'+height+(reduced?'-still':''),dir=OUT+'/'+tag;mkdirSync(dir,{recursive:true});const run={viewport:tag,checks:[],pageErrors:[]};report.runs.push(run);
  const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block',hasTouch:width!==1280,reducedMotion:reduced?'reduce':'no-preference'});
  await ctx.addInitScript(({KEY,s})=>{if(!localStorage.getItem(KEY))localStorage.setItem(KEY,JSON.stringify(s));},{KEY,s:fixture(reduced)});
  const p=await ctx.newPage();p.on('pageerror',e=>run.pageErrors.push(e.message));p.on('console',e=>{if(e.type()==='error')run.pageErrors.push(e.text());});
  const tap=l=>width===1280?l.click():l.tap(),shot=name=>p.screenshot({path:dir+'/'+name+'.png'});
  await p.goto(BASE+'/#S06');
  const mission=p.locator('.carry-mission');
  await p.locator('.learning-rail').waitFor();if(!await mission.count())await tap(p.getByRole('button',{name:'다음',exact:true}));
  await mission.waitFor();await p.waitForFunction(()=>[...document.querySelectorAll('.carry-mission img,.maker-order img')].every(i=>i.complete&&i.naturalWidth));
  const guide=text=>p.waitForFunction(t=>document.querySelector('.next-step')?.textContent.includes(t),text,{timeout:3000}).catch(()=>{throw Error('footer guide does not say: '+text);});
  const station=p.locator('.carry-station'),choice=id=>p.locator(`.carry-choice[data-answer="${id}"]`);
  for(const [i,slot] of order.slots.entries()){
   check(await station.count()===1&&(await station.getAttribute('data-stuff'))===slot.id,'more than one material on the bench at '+slot.id);
   check(await p.locator('.carry-steps .current').innerText().then(t=>t.includes(slot.label)),'current material is not highlighted: '+slot.label);
   check(await p.locator('.carry-choice').count()===0,'question offered before the move: '+slot.id);
   await guide(slot.label+' 그릇을 눌러');await shot(`${i+1}-${slot.id}-1-before`);
   await tap(station);
   if(!reduced&&width!==915){await p.waitForTimeout(slot.id==='honey'?1500:800);await shot(`${i+1}-${slot.id}-2-moving`);}
   await p.locator('.carry-station.seen').waitFor({timeout:8000});
   // 옮긴 뒤 모습: 꿀은 네모 그릇에만, 젤리·스펀지는 네모 그릇 안에 그대로.
   check(slot.id==='honey'?await p.locator('.square .carry-honey.in').count()===1&&await p.locator('.round .carry-honey.in').count()===0:await p.locator(`.square .stuff.${slot.id}`).count()===1&&await p.locator('.round .stuff').count()===0,'moved result is wrong: '+slot.id);
   await shot(`${i+1}-${slot.id}-3-observe`);
   const wrongShape=slot.shape==='same'?'changed':'same',wrongKind=slot.accept[0]==='solid'?'liquid':'solid';
   await tap(choice(wrongShape));check((await p.locator('.carry-fix').innerText())===slot.look,'wrong observation is not sent back to look again: '+slot.id);
   check(await choice('solid').count()===0,'wrong observation moved on to the judgement');
   if(i===0){await tap(p.locator('.carry-replay'));await p.locator('.carry-station.seen').waitFor({timeout:8000});}
   await tap(choice(slot.shape));
   await tap(choice(wrongKind));check((await p.locator('.carry-fix').innerText())===slot.failure,'wrong judgement does not point at the evidence: '+slot.id);
   check(!(await saved(p)).makerDrafts?.S06?.[slot.id],'wrong judgement was recorded: '+slot.id);
   if(i===0)await shot(`${i+1}-${slot.id}-4-wrong-judge`);
   if(slot.id!=='honey'){await tap(p.locator('.carry-press'));await p.waitForTimeout(reduced?250:1300);check(await p.locator('.carry-station.pressed').count()===0,'press did not spring back');}
   else check(await p.locator('.carry-press').count()===0,'honey offers pressing');
   await tap(choice(slot.accept[0]));
   check((await p.locator('.carry-summary').innerText())===slot.observed,'summary sentence missing: '+slot.id);
   check((await saved(p)).makerDrafts.S06[slot.id]===slot.accept[0],'correct judgement not saved: '+slot.id);
   await guide('눌러요');await shot(`${i+1}-${slot.id}-5-done`);
   const boxes=await p.locator('.carry-mission :is(button,.carry-bowl,.carry-ask,.carry-steps li)').evaluateAll(els=>els.filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return {c:e.className,x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height};}));
   check(boxes.every(b=>b.x>=-.5&&b.y>=-.5&&b.right<=width+.5&&b.bottom<=height+.5),'something is clipped by the screen: '+JSON.stringify(boxes.filter(b=>b.right>width||b.bottom>height)));
   const small=await p.locator('.carry-mission button').evaluateAll(els=>els.filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return {t:e.textContent,w:r.width,h:r.height};}).filter(b=>b.w<43.9||b.h<43.9));
   check(!small.length,'touch target under 44px: '+JSON.stringify(small));
   check(await p.locator('.carry-ask').evaluate(e=>e.scrollHeight<=e.clientHeight+1),'question panel needs scrolling: '+slot.id);
   await tap(p.locator('.carry-next'));
  }
  run.checks.push('one material at a time; wrong observation and wrong judgement both loop back without recording');
  await p.locator('.carry-final').waitFor();await guide('전달하기');
  const final=await p.locator('.carry-final').innerText();
  check(/고체[\s\S]*젤리[\s\S]*스펀지[\s\S]*액체[\s\S]*꿀/.test(final),'final summary does not group 고체: 젤리·스펀지 / 액체: 꿀');
  check(await p.locator('.carry-final').evaluate(e=>[...e.children].every(c=>c.scrollHeight<=c.clientHeight+1&&c.getBoundingClientRect().bottom<=e.getBoundingClientRect().bottom+1)),'final summary is cut off');
  check(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow');
  await shot('4-final');
  await tap(p.locator('.maker-deliver'));
  const done=await saved(p);
  check(JSON.stringify(done.deliveries.S06.parts)===JSON.stringify({jelly:'solid',honey:'liquid',sponge:'solid'})&&done.deliveries.S06.attempts===7,'delivery not saved as solved: '+JSON.stringify(done.deliveries.S06));
  await shot('5-delivered');
  // 다시 열어도 끝낸 것으로 읽힌다.
  await p.reload();await p.locator('.learning-rail').waitFor();if(!await mission.count())await tap(p.locator('.learning-rail button').filter({hasText:'제작'}));
  await p.locator('.carry-final').waitFor();check(await p.locator('.maker-deliver').isDisabled(),'reload lost the finished delivery');
  run.checks.push('final summary groups 고체/액체; delivery saved and survives reload');
  check(!run.pageErrors.length,'page errors: '+run.pageErrors.join(' | '));
  await ctx.close();
 }
 report.status='ALL OK';
}catch(e){report.status='FAIL';report.error=e.message;process.exitCode=1;}
finally{await browser.close();writeFileSync(OUT+'/report.json',JSON.stringify(report,null,1));console.log(report.status,report.error??'',JSON.stringify(report.runs.map(r=>[r.viewport,r.checks.length,r.pageErrors.length])));}
