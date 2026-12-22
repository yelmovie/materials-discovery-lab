// 물체·물질 이름표, 두 재료 같은 조건 시험 → 관찰 근거로 고르기, 공방별 다시 실험(2026-12-22) 화면 검사.
// 안드로이드 태블릿 가로·세로에서 손가락(터치)으로 눌러 본다: 버튼 잘림, 연타, 뒤로, 끌기 대신 누르기, 화면 돌리기.
// A 우산 재료 잇기(S02) → 지붕 주문: 이름표, 누르기·끌기 두 방법, 두 재료 시험 전에는 전달 불가, 시험 기록 보고 까닭 고르기.
// B 보관함(S04): 이름표, 같은 조건 기록 두 재료, 성질 고르기.
// C 다시 실험: 지도 → 「다시 실험하기」 → 실험 → 뒤로. 저장된 학생 기록(인증서 포함)이 한 글자도 바뀌지 않는다.
// 실행: PLAYWRIGHT_MODULE_PATH=<playwright 모듈 경로> QA_OUTPUT=<스크린샷 폴더> node tools/check-object-matter.mjs http://127.0.0.1:5471 [1280x800,800x1280]
import {createRequire} from 'node:module';import {createServer} from 'vite';import {mkdirSync,writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const BASE=process.argv[2]||'http://127.0.0.1:5471',KEY='material-workshop-mission.student.v1',OUT=process.env.QA_OUTPUT||'.tmp/object-matter';mkdirSync(OUT,{recursive:true});
const SIZES=(process.argv[3]||'1280x800,800x1280,1024x768,768x1024').split(',').map(s=>s.split('x').map(Number));
if(!['localhost','127.0.0.1'].includes(new URL(BASE).hostname))throw Error('local dev server only');
const vite=await createServer({server:{middlewareMode:true},cacheDir:'.tmp/cache/vite-check-ssr',optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'});
const m=await vite.ssrLoadModule('/src/domain/model.ts'),t=await vite.ssrLoadModule('/src/domain/challenges.ts'),mk=await vite.ssrLoadModule('/src/domain/maker.ts');await vite.close();
const ids=['S01','S02','S03','S04','S05','S06','S07','S08','S09','S10'];
// at 화면 바로 앞까지 마친 학생. 'world'는 다섯 공방을 모두 끝내고 인증서까지 받은 학생.
function fixture(at,patch){
 const s=m.demoSave(m.freshSave().settings),n=at==='world'?10:ids.indexOf(at);s.origin='student';s.name='연구원';s.settings={...s.settings,muted:true};
 s.observations=n>=3?s.observations.map(o=>({...o,origin:'student'})):[];
 s.completedScreens=ids.slice(0,n);s.evidence=s.evidence.slice(0,Math.floor(n/2)).map(e=>({...e,origin:'student'}));
 s.challengeResults=t.challenges.filter(c=>ids.indexOf(c.screen)<n).map(c=>({id:c.id,answer:[...c.answer]}));
 s.deliveries=Object.fromEntries(mk.makerOrders.filter(o=>ids.indexOf(o.screen)<n).map(o=>[o.screen,{parts:Object.fromEntries(o.slots.map(x=>[x.id,x.accept[0]])),attempts:2}]));
 const c=s.checkpoints,f=m.freshSave().checkpoints;
 if(n<2)c.matched=[];if(n<4){c.assignments=[];delete c.assignmentMaterials;}if(n<5)c.solid=[];if(n<6){c.liquidStep=0;c.sandStep=0;c.sand=false;}if(n<8){c.closed=n<7?null:c.closed;c.open=null;c.inflated=false;c.airCompared=false;}if(n<9)c.cannonStep=0;if(n<10)c.cannonJobs=[];
 void f;if(n<5)s.predictions={};else if(n<6)s.predictions={S05:'same',solidConclusion:'same'};if(n<5)s.initialPredictions={};
 s.lastRoute=at;s.lastPhase='activity';s.resumeActivity=ids.includes(at)?at:null;s.mapHits={};s.reportedRevision=at==='world'?s.design.revision:null;
 s.coreComplete=at==='world';s.completionArchive=at==='world'?[{id:s.design.attemptId,name:'연구원',date:'2026-12-01T00:00:00.000Z',design:structuredClone(s.design),evidence:structuredClone(s.evidence),tests:[]}]:[];
 patch?.(s);return s;
}
const check=(v,msg)=>{if(!v)throw Error(msg);};
const want=k=>!process.env.QA_ONLY||process.env.QA_ONLY.includes(k); // QA_ONLY=AB 처럼 구간만 골라 돌린다
const saved=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
const raw=p=>p.evaluate(k=>localStorage.getItem(k),KEY);
const report={status:'running',realTablet:false,browser:'isolated system Chrome (headless, muted), touch emulation',base:BASE,runs:[]};
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
try{
 for(const [width,height] of SIZES){
  const tag=width+'x'+height,dir=OUT+'/'+tag;mkdirSync(dir,{recursive:true});const run={viewport:tag,checks:[],pageErrors:[],small:[]};report.runs.push(run);
  const ok=name=>{run.checks.push(name);console.log(tag,'ok',name);};
  const open=async(at,patch,hash=at)=>{
   const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block',hasTouch:true,isMobile:true,deviceScaleFactor:1});
   await ctx.addInitScript(({KEY,s})=>{if(!localStorage.getItem(KEY))localStorage.setItem(KEY,JSON.stringify(s));sessionStorage.setItem('material-workshop-mission.s03-view','2d');},{KEY,s:fixture(at,patch)});
   const p=await ctx.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>run.pageErrors.push(e.message));p.on('console',e=>{if(e.type()==='error'&&!/Failed to load resource|net::ERR/.test(e.text()))run.pageErrors.push(e.text());});
   await p.goto(BASE+'/#'+hash,{timeout:90000});const touch=await ctx.newCDPSession(p);return {ctx,p,touch};
  };
  // 화면에 실제로 보이고(가려지지 않고) 손가락 크기인지: 지금 눌러야 하는 조작만 본다.
  const reachable=async(p,l,label)=>{
   const r=await l.first().evaluate(e=>{const b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2,top=document.elementFromPoint(x,y);return {w:b.width,h:b.height,inView:b.x>=-.5&&b.y>=-.5&&b.right<=innerWidth+.5&&b.bottom<=innerHeight+.5,hit:!!top&&(e===top||e.contains(top))};});
   check(r.inView&&r.hit,`${label} is off screen or covered: ${JSON.stringify(r)}`);
   if(r.w<43.5||r.h<43.5)run.small.push({label,w:Math.round(r.w),h:Math.round(r.h)});
  };
  const inView=async(p,l,label)=>{const r=await l.first().evaluate(e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,r:b.right,b:b.bottom,w:innerWidth,h:innerHeight,clip:e.scrollWidth>e.clientWidth+1};});check(r.x>=-.5&&r.y>=-.5&&r.r<=r.w+.5&&r.b<=r.h+.5&&!r.clip,`${label} is cut: ${JSON.stringify(r)}`);};
  const noOverflow=async(p,label)=>check(!await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),label+': horizontal overflow');
  const text=l=>l.first().innerText().then(s=>s.replace(/\s+/g,' ').trim());
  const center=async l=>{const b=await l.first().boundingBox();check(b,'no box');return [b.x+b.width/2,b.y+b.height/2];};
  // 연타: 같은 자리를 0.09초 간격으로 두 번 누른다(두 번째는 그 사이 바뀐 화면의 같은 자리에 닿는다).
  const twice=async(p,l)=>{const [x,y]=await center(l);await p.touchscreen.tap(x,y);await p.waitForTimeout(90);await p.touchscreen.tap(x,y);};
  // 손가락 끌기(터치 pointer). 카드를 잡아 목표 가운데까지 끌고 놓는다.
  const fingerDrag=async(touch,from,to)=>{const [x0,y0]=from,[x1,y1]=to;await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x0,y:y0}]});
   for(let i=1;i<=8;i++){await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x0+(x1-x0)*i/8,y:y0+(y1-y0)*i/8}]});await new Promise(r=>setTimeout(r,25));}
   await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
  const settle=async p=>{await p.evaluate(()=>document.fonts.ready);await p.waitForFunction(()=>[...document.images].filter(i=>i.getClientRects().length).every(i=>i.complete),null,{timeout:15000}).catch(()=>{});await p.waitForTimeout(300);};
  const guide=(p,part)=>p.waitForFunction(x=>document.querySelector('.next-step')?.textContent.includes(x),part,{timeout:5000}).catch(async()=>{throw Error(`footer guide does not say "${part}": ${await text(p.locator('.next-step'))}`);});

  // ---- A. 우산 재료 잇기(S02) → 지붕 주문 ----
  if(want('A')){
   const {ctx,p,touch}=await open('S02',s=>{s.predictions.preS02='cloth';});const shot=n=>p.screenshot({path:`${dir}/A-${n}.png`});
   await p.locator('.umbrella-stage .object-matter').waitFor();await settle(p);
   let label=await text(p.locator('.umbrella-stage .object-matter'));
   check(/물체\s*\(만든 것\)\s*우산/.test(label)&&/물질\s*\(만든 재료\)/.test(label)&&!/천|금속|나무/.test(label),'S02 name tag: '+label);
   const notebook=p.locator('.umbrella-stage .part-notebook');check((await text(notebook)).split('→ ?').length===4&&await notebook.locator('p').count()===3,'S02 parts list before matching: '+await text(notebook));await inView(p,p.locator('.umbrella-stage .object-matter'),'S02 name tag');await shot('1-umbrella');ok('S02 물체·물질 이름표(재료 미정)');
   const token=name=>p.locator('.umbrella-stage .drag-token').filter({hasText:name});
   for(const slot of ['canopy','frame','handle'])await reachable(p,p.locator(`[data-drop-slot="${slot}"]`),'S02 slot '+slot);for(const name of ['천','금속','나무'])await reachable(p,token(name),'S02 card '+name);
   // 끌기 대신: 카드를 누른 뒤 놓을 곳을 누른다.
   await token('천').first().tap();await p.locator('[data-drop-slot="canopy"]').first().tap();
   await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).checkpoints.matched.includes('canopy'),KEY);ok('S02 카드 누르기 → 자리 누르기');
   // 손가락으로 끌기
   await fingerDrag(touch,await center(token('금속')),await center(p.locator('[data-drop-slot="frame"]')));
   await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).checkpoints.matched.includes('frame'),KEY,{timeout:5000}).catch(()=>{throw Error('finger drag of the metal card did not place it');});ok('S02 손가락 끌기');
   await token('나무').first().tap();await p.locator('[data-drop-slot="handle"]').first().tap();
   await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).checkpoints.matched.length===3,KEY);
   label=await text(notebook);check([['덮개','천'],['우산살','금속'],['손잡이','나무']].every(([a,b])=>new RegExp(a+'\\s*→ '+b+' ✓').test(label)),'S02 parts list after matching: '+label);
   check(await notebook.locator('p').count()<=1,'after all three are joined only the part being looked at keeps its note');
   const next=p.locator('.activity-footer>button.primary');await next.waitFor();await reachable(p,next,'S02 footer button');await noOverflow(p,'S02 lab');await shot('2-matched');ok('S02 이름표에 재료 채워짐 · 아래 단추 보임');
   // 연타: 「주문 제작 시작」을 두 번 눌러도 주문 제작을 건너뛰지 않는다.
   await twice(p,next);await p.waitForTimeout(500);
   check(await p.locator('.maker-mission').count()===1&&await p.locator('.transfer-workspace').count()===0,'double tap on the footer button skipped the maker order');ok('연타: 주문 제작을 건너뛰지 않음');
   const bench=p.locator('.maker-mission');await settle(p);
   const tag=bench.locator('.maker-fields .object-matter');label=await text(tag);check(/물체\s*\(만든 것\)\s*작은 지붕/.test(label)&&/물질\s*\(만든 재료\)/.test(label),'bench name tag: '+label);await inView(p,tag,'bench name tag');await shot('3-bench');ok('지붕 주문 이름표');
   const choice=name=>bench.locator('.maker-choice-row button').filter({hasText:name}),socket=slot=>bench.locator(`.maker-socket[data-slot="${slot}"] .maker-socket-area`),trial=bench.locator('.maker-actions .primary');
   const put=async(name,slot)=>{await reachable(p,choice(name),name);await choice(name).first().tap();await socket(slot).first().tap();};
   await put('플라스틱 판','roof');await put('금속 막대','support');
   check(await choice('플라스틱 판').getAttribute('data-fitted')!==null&&await choice('금속 막대').getAttribute('data-fitted')!==null,'bench materials are not marked as fitted');ok('작업대 재료 누르기 → 자리 누르기');
   await reachable(p,trial,'trial button');await twice(p,trial);await p.locator('.maker-scene.trial-pass').waitFor({timeout:8000});
   const deliver=bench.locator('.maker-deliver');check(await deliver.isDisabled()&&(await text(deliver)).includes('두 재료를 모두 시험해 봐'),'deliver must wait for the second material: '+await text(deliver));await guide(p,'수건 천도 같은 조건');await inView(p,deliver,'deliver button');await shot('4-first-pass');ok('한 재료만 시험하면 전달 불가 · 다른 재료 안내');
   // 화면 돌리기: 가로↔세로로 바꿔도 조작이 화면 안에 있다.
   await p.setViewportSize({width:height,height:width});await p.waitForTimeout(500);await reachable(p,choice('수건 천'),'cloth choice after rotation');await inView(p,deliver,'deliver after rotation');await noOverflow(p,'bench after rotation');await p.screenshot({path:`${dir}/A-4r-rotated.png`});
   await p.setViewportSize({width,height});await p.waitForTimeout(500);ok('화면 돌리기 뒤에도 조작이 보임');
   // 두 번째 재료는 손가락으로 끌어 놓는다(같은 받침 = 같은 조건).
   await fingerDrag(touch,await center(choice('수건 천')),await center(bench.locator('.maker-scene')));
   await bench.locator('.maker-scene[data-parts~="roof-cloth"]').waitFor({timeout:5000}).catch(()=>{throw Error('finger drag of the cloth did not fit it');});
   await trial.tap();await p.locator('.maker-scene.trial-fail').waitFor({timeout:8000});await shot('5-cloth-leaks');ok('둘째 재료 끌어 놓기 · 같은 조건 시험');
   await put('플라스틱 판','roof');await p.locator('.maker-scene.trial-pass').waitFor({timeout:1500}).catch(()=>{throw Error('a combination that was already tested should show its result again');});
   check(!await deliver.isDisabled()&&(await text(deliver)).includes('전달하기'),'deliver should open after both materials: '+await text(deliver));await reachable(p,deliver,'deliver button');
   await twice(p,deliver);const dialog=p.locator('dialog.maker-reason-dialog[open]');await dialog.waitFor();await settle(p);
   // 연타: 창이 열리자마자 닿은 보기는 고른 것으로 치지 않는다.
   const right=await center(dialog.locator('.choice').filter({hasText:'물이 스며들지 않아서'})),[dx,dy]=await center(deliver);await p.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
   await p.touchscreen.tap(dx,dy);await p.waitForTimeout(120);await p.touchscreen.tap(...right);await p.waitForTimeout(250);check(await dialog.count()===1&&!(await saved(p)).deliveries.S02,'a tap right after the dialog opened chose a reason');await p.waitForTimeout(350);
   check(!(await saved(p)).deliveries.S02,'delivered before a reason was chosen');
   label=await text(dialog);for(const part of ['같은 조건','수건 천','물이 스며들었어요','플라스틱 판','물이 스며들지 않았어요','지붕 재료를 고른 까닭은?'])check(label.includes(part),`reason dialog lacks "${part}": ${label}`);
   for(const o of ['물이 스며들지 않아서','색이 고와서','만지면 부드러워서'])await reachable(p,dialog.locator('.choice').filter({hasText:o}),'reason '+o);await shot('6-reason');ok('시험 기록(두 재료) 보고 까닭 고르기 창');
   await dialog.locator('.choice').filter({hasText:'색이 고와서'}).tap();await dialog.locator('.assignment-feedback').waitFor();check(!(await saved(p)).deliveries.S02,'a reason that was not observed delivered the order');
   await twice(p,dialog.locator('.choice').filter({hasText:'물이 스며들지 않아서'}));await dialog.waitFor({state:'detached'});
   const d=(await saved(p)).deliveries.S02;check(d&&d.parts.roof==='plastic'&&d.parts.support==='metal'&&d.attempts===2,'delivery record: '+JSON.stringify(d));await shot('7-delivered');ok('관찰 근거를 골라야 전달 · 연타해도 시험 2회로 기록');
   await ctx.close();
  }
  // ---- B. 보관함 창·모서리(S04) ----
  if(want('B')){
   const {ctx,p,touch}=await open('S04',s=>{s.predictions.preS04='through';});const shot=n=>p.screenshot({path:`${dir}/B-${n}.png`});
   await p.locator('.assignment-stage').waitFor();await settle(p);
   const card=name=>p.locator('.assignment-stage .drag-token').filter({hasText:name}),panel=p.locator('.assignment-stage .tools');
   await p.waitForFunction(()=>document.querySelectorAll('.assignment-stage [data-drop-slot]').length>=2);await settle(p);
   for(const slot of ['window','bumper'])await reachable(p,p.locator(`[data-drop-slot="${slot}"]`),'S04 slot '+slot);
   await card('투명 유리').first().tap();await p.locator('[data-drop-slot="window"]').first().tap();await panel.locator('.object-matter').waitFor();await settle(p);
   let label=await text(panel.locator('.object-matter'));check(/물체\s*\(만든 것\)\s*관찰창/.test(label)&&/물질\s*\(만든 재료\)\s*투명 유리/.test(label),'S04 name tag: '+label);
   label=await text(panel.locator('.evidence-card'));check(label.includes('같은 조건 · 빛 비추기')&&label.includes('뒤쪽 표시가 보였어')&&label.includes('보이지 않았어')&&!label.includes('이 재료')&&await panel.locator('.evidence-card .material-thumb').count()===2,'S04 two-material record: '+label);
   await inView(p,panel.locator('.object-matter'),'S04 name tag');await inView(p,panel.locator('.evidence-card'),'S04 record');
   for(const o of ['빛이 통과한다','눌렸다가 돌아온다','모양을 단단히 유지한다'])await reachable(p,panel.locator('.property-choices .choice').filter({hasText:o}),'property '+o);await noOverflow(p,'S04');await shot('1-window');ok('S04 이름표 · 같은 조건 기록 두 재료 · 보기 세 개 보임');
   await twice(p,panel.locator('.property-choices .choice').filter({hasText:'빛이 통과한다'}));await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).checkpoints.assignments.includes('window'),KEY);ok('관찰창: 투명 근거로 결정(연타)');
   await fingerDrag(touch,await center(card('부드러운 고무')),await center(p.locator('[data-drop-slot="bumper"]')));
   await p.waitForFunction(()=>document.querySelector('.assignment-stage .tools .object-matter')?.textContent.includes('부드러운 고무'),null,{timeout:5000}).catch(()=>{throw Error('finger drag of the rubber card did not place it');});
   label=await text(panel.locator('.evidence-card'));check(label.includes('같은 조건 · 누르고 놓기')&&label.includes('원래 모습으로 돌아왔어')&&label.includes('그대로였어'),'S04 bumper record: '+label);await shot('2-bumper');
   await panel.locator('.property-choices .choice').filter({hasText:'눌렸다가 돌아온다'}).tap();await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).checkpoints.assignments.length===2,KEY);
   await reachable(p,p.locator('.activity-footer>button.primary'),'S04 footer button');await shot('3-done');ok('모서리 보호대: 손가락 끌기 · 같은 조건 기록 · 결정');
   await ctx.close();
  }
  // ---- C. 공방별 다시 실험 ----
  if(want('C')){
   const {ctx,p}=await open('world');const shot=n=>p.screenshot({path:`${dir}/C-${n}.png`});
   await p.locator('.world-page[data-map-ready="true"]').waitFor({timeout:60000});await p.waitForTimeout(1200);const before=await raw(p);
   const enter=async()=>{await p.locator('.map-node[data-node="place"]').nth(1).dispatchEvent('click');await p.locator('.workshop-conversation').waitFor({timeout:60000});};
   await reachable(p,p.locator('.map-next-action'),'map next action');
   await enter();await settle(p);const redo=p.locator('.workshop-actions button').filter({hasText:'다시 실험하기'});
   await reachable(p,redo,'redo button');await reachable(p,p.locator('.workshop-actions .primary'),'continue button');await shot('1-mission');ok('의뢰 창에 「다시 실험하기」 · 단추 안 잘림');
   await twice(p,redo);await p.waitForFunction(()=>location.hash==='#S03');await p.locator('.learning-rail').waitFor({timeout:30000});

   check((await text(p.locator('.toast'))).includes('기록과 인증서는 그대로'),'no practice notice');await shot('2-practice');
   // 알림이 떠 있는 동안은 제목 칩이 숨는다(기존 설계). 알림을 닫으면 제목 옆에 「다시 실험」 표시가 남는다.
   await p.locator('.toast button').tap();const mark=p.locator('.activity-heading .practice-mark');await mark.waitFor();check((await text(mark)).includes('다시 실험'),'no practice mark beside the activity title');await inView(p,mark,'practice mark');await inView(p,p.locator('.activity-heading h1'),'activity title with practice mark');await shot('2b-practice-mark');
   if(await p.locator('.pre-guess .choice').count())await p.locator('.pre-guess .choice').first().tap();
   await p.locator('.samples-stage').waitFor();check(await p.locator('.comparison-progress .done').count()===0,'practice should start with no test done');
   await p.locator('.sample-simple-run').tap();await p.locator('.sample-answer-options').waitFor({timeout:8000});await p.locator('.sample-answer-options .choice').filter({hasText:'늘어났다가 원래 모습으로 돌아왔어'}).tap();
   await p.locator('.sample-feedback.success').waitFor();await shot('3-redo');check(await raw(p)===before,'a practice test changed the saved record');ok('다시 실험: 처음부터 다시 · 저장 기록 그대로');
   // 뒤로(안드로이드 뒤로 = 브라우저 뒤로): 지도로 나가며 다시 실험이 끝난다.
   await p.goBack();await p.waitForFunction(()=>location.hash==='#world');await p.locator('.world-page').waitFor();
   check((await text(p.locator('.toast'))).includes('다시 실험 끝'),'no end notice');const after=await saved(p);
   check(await raw(p)===before&&after.coreComplete&&after.completionArchive.length===1&&after.evidence.length===5&&after.observations.length===24,'record changed after leaving practice');ok('뒤로: 지도로 나감 · 인증서·기록 그대로');
   // 위쪽 「이전」 단추로도 나간다.
   await p.locator('.world-page[data-map-ready="true"]').waitFor({timeout:60000});await enter();await p.locator('.workshop-actions button').filter({hasText:'다시 실험하기'}).tap();await p.waitForFunction(()=>location.hash==='#S03');
   await reachable(p,p.locator('button[aria-label="이전"]'),'back button');await p.locator('button[aria-label="이전"]').tap();await p.waitForFunction(()=>location.hash==='#world');check(await raw(p)===before,'record changed after the back button');ok('「이전」 단추: 지도로 나감 · 기록 그대로');
   await ctx.close();
  }
  // D. 끝낸 활동 안의 「모래 다시 붓기」도 기록을 지우지 않는다(전에는 저장된 모래 단계와 결론이 지워졌다).
  if(want('D')){
   const {ctx,p}=await open('world',s=>{s.lastRoute='S06';s.resumeActivity='S06';},'S06');
   await p.locator('.sand-simulation').waitFor({timeout:30000});await p.getByText('다시 보기',{exact:true}).tap();
   const again=p.locator('.liquid-stage button').filter({hasText:'모래 다시 붓기'});await again.waitFor();await reachable(p,again,'pour again button');
   await twice(p,again);await p.locator('.toast').filter({hasText:'다시 실험'}).waitFor();await p.screenshot({path:`${dir}/D-1-s06-redo.png`});
   let s=await saved(p);check(s.predictions.liquidConclusion==='same'&&s.predictions.sandConclusion==='solid'&&s.checkpoints.liquidStep===3&&s.checkpoints.sand,'S06 redo erased the saved answers');
   await p.locator('.toast button').tap();await reachable(p,p.locator('button[aria-label="공방 지도"]'),'map button');
   await p.locator('button[aria-label="공방 지도"]').tap();await p.waitForFunction(()=>location.hash==='#world');s=await saved(p);
   check(s.predictions.sandConclusion==='solid'&&s.checkpoints.sand&&s.completedScreens.length===10&&s.coreComplete,'S06 record changed after leaving');ok('S06 「모래 다시 붓기」: 화면만 다시 · 기록 그대로');
   await ctx.close();
  }
  check(!run.pageErrors.length,'page errors: '+run.pageErrors.join(' | '));
 }
 report.status='pass';
}catch(e){report.status='fail';report.error=String(e.stack||e).split('\n').slice(0,4).join(' / ');console.error(report.error);process.exitCode=1;}
finally{await browser.close();writeFileSync(OUT+'/report.json',JSON.stringify(report,null,1));console.log(report.status,JSON.stringify(report.runs.map(r=>({viewport:r.viewport,checks:r.checks.length,small:r.small,errors:r.pageErrors.length}))));}
process.exit(process.exitCode??0); // 브라우저가 닫힌 뒤에도 node가 남아 차로를 붙잡지 않게
