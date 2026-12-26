// 발명 제작소 공기 물대포(S09 조립 · S10 제작소 세 곳 고치기, 2026-12-11) 화면 검사.
// S09: 미리 생각 → 통(틀린 후보 써 보기 → 플라스틱 병) → 마개(새는 마개 → 고무 마개) → 펌프 3번 → 집게 풀기.
// S10: 미리 생각 → 고칠 곳 누르기 → 모자란 공기로 창문 쏘기(실패) → 화분 → 렌즈에 물(젖음) → 물 빼고 렌즈 → 펌프 3번으로 창문. 차례마다 빛나는 것 하나.
// 실행: PLAYWRIGHT_MODULE_PATH=<playwright 모듈 경로> QA_OUTPUT=<스크린샷 폴더> node tools/check-water-cannon.mjs http://127.0.0.1:5461
import {createRequire} from 'node:module';import {createServer} from 'vite';import {mkdirSync,writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const BASE=process.argv[2]||'http://127.0.0.1:5461',KEY='material-workshop-mission.student.v1',OUT=process.env.QA_OUTPUT||'.tmp/water-cannon';mkdirSync(OUT,{recursive:true});
if(!['localhost','127.0.0.1'].includes(new URL(BASE).hostname))throw Error('local dev server only');
const vite=await createServer({server:{middlewareMode:true},cacheDir:'.tmp/cache/vite-check-ssr',optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'});
const m=await vite.ssrLoadModule('/src/domain/model.ts'),t=await vite.ssrLoadModule('/src/domain/challenges.ts');await vite.close();
// S08까지 마친 학생(S09) 또는 물대포를 만든 학생(S10). 미리 생각은 비워 둬서 그 화면도 지나가게 한다.
function fixture(at,reduced){
 const s=m.demoSave(m.freshSave().settings);s.origin='student';s.settings={...s.settings,muted:true,reducedMotion:reduced};
 s.observations=s.observations.map(o=>({...o,origin:'student'}));s.evidence=s.evidence.slice(0,4).map(e=>({...e,origin:'student'}));
 s.completedScreens=['S01','S02','S03','S04','S05','S06','S07','S08',...(at==='S10'?['S09']:[])];s.lastRoute=at;s.lastPhase='activity';s.resumeActivity=at;
 s.challengeResults=s.challengeResults.filter(r=>!/^S(09|10)-/.test(r.id));s.checkpoints.cannonStep=at==='S10'?3:0;s.checkpoints.cannonJobs=[];
 delete s.predictions.preS09;delete s.predictions.preS10;delete s.predictions.cannonConclusion;delete s.predictions.cannonUseConclusion;s.reportedRevision=null;s.coreComplete=false;s.completionArchive=[];return s;
}
const check=(v,msg)=>{if(!v)throw Error(msg);};
const saved=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
const report={status:'running',realTablet:false,browser:'isolated system Chrome (headless, muted)',runs:[]};
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
try{
 for(const [width,height,reduced] of [[1280,800,false],[1024,768,false],[915,412,false],[1280,800,true]]){
  const tag=width+'x'+height+(reduced?'-still':''),dir=OUT+'/'+tag;mkdirSync(dir,{recursive:true});const run={viewport:tag,checks:[],pageErrors:[],small:[]};report.runs.push(run);
  const touch=width!==1280;
  const open=async at=>{
   const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block',hasTouch:touch,reducedMotion:reduced?'reduce':'no-preference'});
   await ctx.addInitScript(({KEY,s})=>{if(!localStorage.getItem(KEY))localStorage.setItem(KEY,JSON.stringify(s));},{KEY,s:fixture(at,reduced)});
   const p=await ctx.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>run.pageErrors.push(e.message));p.on('console',e=>{if(e.type()==='error')run.pageErrors.push(e.text());});
   await p.goto(BASE+'/#'+at,{timeout:90000});return {ctx,p};
  };
  const tools=p=>p.locator('.cannon-stage .tools');
  const tapper=p=>l=>touch?l.first().tap():l.first().click();
  // 화면에 실제로 보이고(가려지지 않고) 손가락 크기인지: 지금 눌러야 하는 조작만 본다.
  const reachable=async(p,l,label)=>{
   const r=await l.first().evaluate(e=>{const b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2,top=document.elementFromPoint(x,y);return {w:b.width,h:b.height,inView:b.x>=-.5&&b.y>=-.5&&b.right<=innerWidth+.5&&b.bottom<=innerHeight+.5,hit:!!top&&(e===top||e.contains(top))};});
   check(r.inView&&r.hit,`${label} is off screen or covered: ${JSON.stringify(r)}`);
   if(r.w<43.5||r.h<43.5)run.small.push({label,w:Math.round(r.w),h:Math.round(r.h)});
  };
  const layout=async(p,label)=>{
   const r=await p.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,rig:(()=>{const b=document.querySelector('.wc-rig')?.getBoundingClientRect();return b&&{h:b.height,bottom:b.bottom,inView:b.bottom<=innerHeight+1&&b.top>=-1};})()}));
   check(!r.overflow,label+': horizontal overflow');check(r.rig&&r.rig.inView&&r.rig.h>=150,label+': picture is cut or too small '+JSON.stringify(r.rig));
  };
  const guide=(p,text)=>p.waitForFunction(t=>document.querySelector('.next-step')?.textContent.includes(t),text,{timeout:4000}).catch(()=>{throw Error('footer guide does not say: '+text);});

  // 두 번째 새 의뢰 그림도 본다: 첫 의뢰를 푼 기록을 넣고 다시 연다.
  const secondChallenge=async(p,tap,first,name)=>{
   await p.evaluate(([k,id,answer])=>{const s=JSON.parse(localStorage.getItem(k));s.challengeResults.push({id,answer});localStorage.setItem(k,JSON.stringify(s));},[KEY,first.id,first.answer]);
   await p.reload();await p.locator('.activity-footer>button:not([disabled])').waitFor();await tap(p.locator('.activity-footer>button'));
   await p.locator('#challenge-title').waitFor({state:'attached'});await p.waitForFunction(()=>[...document.querySelectorAll('img')].every(i=>i.complete));
   check(await p.locator('#challenge-title').textContent()!==first.title,'second challenge did not open');await p.screenshot({path:dir+'/'+name+'.png'});
  };
  // ---- S09 ----
  let {ctx,p}=await open('S09');let tap=tapper(p);const shot=name=>p.screenshot({path:dir+'/'+name+'.png'});
  await p.locator('.pre-guess').waitFor();await shot('S09-0-guess');
  await tap(p.locator('.pre-guess .choice').filter({hasText:'물이 밀려 나가요'}));
  await p.locator('.wc-build').waitFor();await p.waitForFunction(()=>[...document.querySelectorAll('.cannon-stage img, .cannon-stage image')].every(i=>i.tagName==='image'||i.complete&&i.naturalWidth));
  await guide(p,'받침대');await layout(p,'S09 start');await shot('S09-1-start');
  const step=async()=>(await saved(p)).checkpoints.cannonStep;
  const put=async(label,slot)=>{
   const token=p.locator('.drag-token').filter({hasText:label}),zone=p.locator(`[data-drop-slot="${slot}"]`);
   await reachable(p,token,'token '+label);
   if(width===1280&&!reduced&&label==='종이 상자'){
    // 마우스로 실제로 끌어 놓기(누르고 → 옮기고 → 놓기).
    const a=await token.boundingBox(),b=await zone.boundingBox();await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();
    for(let i=1;i<=12;i++)await p.mouse.move(a.x+a.width/2+(b.x+b.width/2-a.x-a.width/2)*i/12,a.y+a.height/2+(b.y+b.height/2-a.y-a.height/2)*i/12);
    await p.mouse.up();run.checks.push('mouse drag drops a picture piece on the stand');
   }else{await tap(token);await reachable(p,zone,'slot '+slot);await tap(zone);}
   await p.locator('.drag-token.placed').filter({hasText:label}).waitFor({timeout:4000});
  };
  const record=async(kind,n)=>{await p.waitForFunction(([k,n])=>document.querySelectorAll('.wc-records li.'+k).length===n,[kind,n],{timeout:8000});};
  await put('종이 상자','stand');await guide(p,'물통');await reachable(p,p.locator('.wc-jug'),'water jug');
  await tap(p.locator('.wc-jug'));await record('no',1);await shot('S09-2-paper-box');check(await step()===0,'paper box advanced the build');
  await put('그물 주머니','stand');await tap(tools(p).getByRole('button',{name:'물 붓기'}));await record('no',2);await shot('S09-3-net-bag');check(await step()===0,'net bag advanced the build');
  await put('플라스틱 병','stand');await tap(tools(p).getByRole('button',{name:'물 붓기'}));await record('ok',1);check(await step()===1,'bottle did not save step 1');
  await shot('S09-4-bottle');const nextCap=tools(p).getByRole('button',{name:'마개 고르기 →'});await reachable(p,nextCap,'next to caps');await tap(nextCap);
  await guide(p,'병 입구');await put('휴지 뭉치','mouth');await reachable(p,p.locator('.wc-pump'),'pump');await tap(p.locator('.wc-pump'));
  await record('no',1);check(await p.locator('.wc-hiss').count()===1,'leaky cap shows no escaping air');await shot('S09-5-tissue-leak');check(await step()===1,'tissue cap advanced the build');
  await put('나무 마개','mouth');await tap(tools(p).getByRole('button',{name:'펌프 한 번 누르기'}));await record('no',2);
  await put('고무 마개','mouth');await tap(tools(p).getByRole('button',{name:'펌프 한 번 누르기'}));await record('ok',1);check(await step()===2,'rubber cap did not save step 2');
  await shot('S09-6-rubber');await tap(tools(p).getByRole('button',{name:'발사 준비 →'}));
  await guide(p,'펌프');for(let i=1;i<=3;i++){await tap(p.locator('.wc-pump'));await p.waitForFunction(n=>document.querySelectorAll('.wc-air-dot').length===n,i*4);}
  await shot('S09-7-air');const clip=p.locator('.wc-clip');await reachable(p,clip,'clip');await tap(clip);
  await p.locator('.wc-build[data-fired="true"]').waitFor({timeout:8000});check(await step()===3,'firing did not finish the build');
  // 결론 문장은 고르기 전에는 없고, 본 것 → 그래서 두 조각을 고르면 뜬다(2026-12-25). 틀린 조각은 기록하지 않는다.
  check(!(await tools(p).locator('.evidence-card').count()),'the fire record showed before the student picked');
  await tap(tools(p).getByRole('button',{name:'물이 병에 그대로 남았으니'}));check(!(await tools(p).locator('.evidence-card').count()),'a wrong piece was recorded');
  await tap(tools(p).getByRole('button',{name:'물이 뿜어 나갔으니'}));await tap(tools(p).getByRole('button',{name:'공기가 물을 밀어냈어.'}));
  check((await tools(p).locator('.evidence-card').textContent()).includes('밀어냈어'),'fire record missing');
  await shot('S09-8-fired');await layout(p,'S09 fired');
  const finishBtn=p.locator('.activity-footer>button');await p.waitForFunction(()=>{const b=document.querySelector('.activity-footer>button');return b&&!b.disabled&&b.textContent.includes('새 의뢰');});
  run.checks.push('S09: wrong containers and caps are tried and recorded without advancing; the right ones save each step; three pumps then the clip fire');
  // 다시 열면 만든 물대포가 그대로다.
  await p.reload();await p.locator('.wc-build[data-fired="true"]').waitFor();run.checks.push('S09 reload keeps the finished cannon');
  await tap(finishBtn);await p.locator('#challenge-title').waitFor({state:'attached'});await p.waitForFunction(()=>[...document.querySelectorAll('img')].every(i=>i.complete));await shot('S09-9-challenge-d');
  await secondChallenge(p,tap,t.challengesFor('S09')[0],'S09-10-challenge-e');
  await ctx.close();

  // ---- S10 ----
  ({ctx,p}=await open('S10'));tap=tapper(p);const shot10=name=>p.screenshot({path:dir+'/'+name+'.png'});
  await p.locator('.pre-guess').waitFor();await tap(p.locator('.pre-guess .choice').filter({hasText:'공기를 더 많이 넣어요'}));
  await p.locator('.wc-use').waitFor();await layout(p,'S10 start');await shot10('S10-1-start');
  const jobs=async()=>[...(await saved(p)).checkpoints.cannonJobs].sort().join(',');
  const nozzle=p.locator('.wc-nozzle');
  // 처음에는 고칠 곳만 빛나고 병 속·펌프 단추는 아직 없다.
  await guide(p,'고칠 곳');check(await p.locator('.wc-target.is-hint').count()===3&&await tools(p).locator('.wc-job.is-hint').count()===3,'the three places do not glow at the start');
  check(await tools(p).getByRole('button',{name:/펌프 누르기/}).count()===0,'pump shows before a place is picked');
  // 고칠 곳은 그림을 눌러도, 목록을 눌러도 된다. 누르면 노즐이 그쪽을 겨눈다.
  let turn=0;
  const pick=async job=>{
   const place=turn++%2?tools(p).locator('.wc-job').nth(['plant','lens','window'].indexOf(job)):p.locator(`.wc-target[data-job="${job}"]`);
   await reachable(p,place,'place '+job);await tap(place);
   await p.locator(`.wc-target.is-picked[data-job="${job}"]`).waitFor({timeout:4000});
  };
  const lit=async name=>{check(await tools(p).getByRole('button',{name}).getAttribute('data-next-action')==='true',`${name} is not the lit next move`);};
  // swap: 바로 앞에서 병 속이 안 맞아 못 고친 자리다. 그때는 펌프가 아니라 바꿔야 할 병 속 단추 하나만 빛나고, 바꾸면 펌프가 빛난다(2026-12-12). 처음 빗나간 곳이면 아무것도 빛나지 않는다(2026-12-26).
  const fire=async(mode,job,pumps,expect,swap=false)=>{
   await pick(job);
   // 2026-12-26 처음 빗나간 곳은 까닭 글만 먼저 보이고 아무것도 빛나지 않는다(병 속 바꾸기 빛은 같은 곳에서 두 번째로 빗나갈 때부터).
   if(swap)check(await tools(p).locator('.wc-controls').getAttribute('data-swap')===null&&await tools(p).locator('[data-next-action=true]').count()===0&&await p.locator('.wc-pump.is-hint').count()===0,`after the first wrong filling something is lit before "${mode}"`);
   else await lit(/펌프 누르기/);
   await tap(tools(p).locator('.choice').filter({hasText:mode==='water'?'물 채우기':'물 빼기'}));
   if(swap){check(await tools(p).locator('.wc-controls').getAttribute('data-swap')===null,'the filling hint stays after switching');await lit(/펌프 누르기/);}
   for(let i=0;i<pumps;i++)await tap(i%2?tools(p).getByRole('button',{name:/펌프 누르기/}):p.locator('.wc-pump'));
   // 2026-12-26 채운 뒤 같은 곳을 한 번 더 눌러도 공기가 남는다(다른 곳으로 바꿀 때만 비운다).
   if(pumps===3){await tap(p.locator(`.wc-target[data-job="${job}"]`));check(/3\/3/.test(await p.locator('.wc-pump').getAttribute('aria-label')),'tapping the picked place again emptied the air');run.checks.push('tapping the picked place again keeps the air');}
   const go=tools(p).getByRole('button',{name:'집게 풀어 쏘기'});await lit('집게 풀어 쏘기');await reachable(p,go,'fire button');await tap(go);
   // 결과 글은 아래 안내 줄 한 곳에만 나온다(다 끝나면 안내 줄은 예상 비교로 바뀐다).
   await p.waitForFunction(t=>document.querySelector('.next-step')?.textContent.includes(t)||document.querySelectorAll('.wc-target.is-done').length===3,expect,{timeout:8000}).catch(async()=>{throw Error(`${mode}/${job}/${pumps}: guide "${await p.locator('.next-step').textContent()}" lacks "${expect}"`);});
  };
  if(width===1280&&!reduced){
   // 마우스로 노즐 끝을 위로 끌면 높은 창문을 겨눈다.
   const b=await nozzle.boundingBox();await p.mouse.move(b.x+b.width*.8,b.y+b.height/2);await p.mouse.down();
   for(let i=1;i<=10;i++)await p.mouse.move(b.x+b.width*.8+i*2,b.y+b.height/2-i*12);await p.mouse.up();
   await p.locator('.wc-target.is-picked[data-job="window"]').waitFor({timeout:4000}).catch(()=>{throw Error('dragging the nozzle up did not aim at the window');});run.checks.push('mouse drag turns the nozzle to the high window');
  }
  await fire('water','window',1,'못 갔어');check(await jobs()==='','short shot was credited');check(await p.locator('.wc-target.is-picked[data-job="window"]').count()===1,'a missed place did not stay picked');await shot10('S10-2-short');
  await fire('water','plant',1,'새싹');check(await jobs()==='plant','plant not credited');
  // 고친 뒤에는 남은 두 곳만 다시 빛나고, 안내가 다음에 누를 곳을 말한다.
  await guide(p,'다음에 고칠 곳');check(await p.locator('.wc-target.is-hint').count()===2&&await p.locator('.wc-target.is-picked').count()===0,'the two places left do not glow after a fix');await shot10('S10-3-plant');
  await fire('water','lens',1,'젖었어');check(await p.locator('.wc-target.is-wet').count()===1,'wet lens not shown');check(await jobs()==='plant','wet lens was credited');await shot10('S10-4-wet-lens');
  await fire('air','lens',2,'렌즈 먼지',true);check(await jobs()==='lens,plant','lens not credited');await shot10('S10-5-lens');
  await fire('water','window',3,'창문');check(await jobs()==='lens,plant,window','window not credited');
  check(await p.locator('.wc-target.is-done').count()===3,'cleaned pictures not shown');await shot10('S10-6-done');await layout(p,'S10 done');
  check(!(await p.locator('.tools .evidence-card').count()),'the S10 record showed before the student picked');
  await tap(p.locator('.tools').getByRole('button',{name:'펌프를 많이 누를수록 물이 멀리 갔으니'}));await tap(p.locator('.tools').getByRole('button',{name:'공기 양으로 쏘는 힘을 바꿀 수 있어.'}));
  check((await p.locator('.tools .evidence-card').textContent()).includes('공기 양'),'S10 record missing');
  await p.waitForFunction(()=>{const b=document.querySelector('.activity-footer>button');return b&&!b.disabled&&b.textContent.includes('새 의뢰');});
  run.checks.push('S10: short shot, wet lens and air-only lens all explained; three jobs credited once each and shown as fixed');
  await p.reload();await p.locator('.wc-use').waitFor();check(await p.locator('.wc-target.is-done').count()===3,'reload lost the fixed targets');
  await tap(p.locator('.activity-footer>button'));await p.locator('#challenge-title').waitFor({state:'attached'});await p.waitForFunction(()=>[...document.querySelectorAll('img')].every(i=>i.complete));await shot10('S10-7-challenge-d');
  await secondChallenge(p,tap,t.challengesFor('S10')[0],'S10-8-challenge-e');
  await ctx.close();
  check(!run.pageErrors.length,'page errors: '+run.pageErrors.join(' | '));
  run.status='PASS';
 }
 report.status='PASS';
}catch(e){report.status='FAIL';report.error=String(e.stack||e);process.exitCode=1;}
finally{writeFileSync(OUT+'/report.json',JSON.stringify(report,null,2));await browser.close();console.log(JSON.stringify({status:report.status,error:report.error?.split('\n')[0],runs:report.runs.map(r=>({v:r.viewport,status:r.status,small:r.small,errors:r.pageErrors.length}))},null,1));}
