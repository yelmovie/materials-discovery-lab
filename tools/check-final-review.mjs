// Local production-build QA. All learner progress in fullFlow is earned through visible UI.
// Usage: PLAYWRIGHT_MODULE_PATH=<module> node tools/check-final-review.mjs <local URL> [1280x800,1024x768]
// No deployment, external writes, real-device claims, precise dragging or press-and-hold.
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createServer} from 'vite';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const BASE=(process.argv[2]||'http://127.0.0.1:5399').replace(/\/$/,'');
if(!['127.0.0.1','localhost'].includes(new URL(BASE).hostname))throw Error('Local build only');
const views=(process.argv[3]||'1280x800,1024x768').split(',');
const OUT=resolve(process.env.QA_OUTPUT||'.tmp/final-review');mkdirSync(OUT,{recursive:true});
const KEY='material-workshop-mission.student.v1',VIEW='material-workshop-mission.s03-view';
const vite=await createServer({server:{middlewareMode:true},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'});
const [m,t,maker]=await Promise.all(['model','challenges','maker'].map(n=>vite.ssrLoadModule('/src/domain/'+n+'.ts')));
await vite.close();
const report={base:BASE,browser:'isolated headless system Chrome',realTablet:false,runs:[],regressions:[],errors:[]};
let page,where='startup',browser;
const check=(v,msg)=>{if(!v)throw Error(where+': '+msg);};
const saved=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
async function tap(loc){await loc.first().click({timeout:15000});}
const role=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'});
const footer=p=>p.locator('.activity-footer>button');
async function waitFooter(p,text){await p.waitForFunction(t=>{const b=document.querySelector('.activity-footer>button');return b&&!b.disabled&&b.innerText.includes(t);},text,{timeout:20000});}
async function route(p,id){await p.waitForFunction(r=>location.hash==='#'+r,id,{timeout:25000});}
async function screenshot(p,dir,name){await p.screenshot({path:join(dir,name+'.png')});}
async function collectLayout(p,label,run){
 const bounds=await p.evaluate(()=>({width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth,controls:[...document.querySelectorAll('.activity-footer>button,.sample-simple-run,.test-simple-run,.core-step,.air-retry')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return {text:e.textContent.trim(),x:r.x,y:r.y,width:r.width,height:r.height,inViewport:r.x>=0&&r.y>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1};})}));
 run.layouts.push({label,...bounds});check(bounds.documentWidth<=bounds.width+1,'horizontal page overflow');
 for(const c of bounds.controls)check(c.inViewport,'control outside viewport: '+c.text);
}
async function card(p){
 for(let i=0;i<60;i++){
  const take=p.locator('.rc-layer:not(.is-leaving) .rc-take.is-ready');
  if(await take.count()){
   // The reward button deliberately bobs forever. Use a real pointer click at its visible centre.
   await take.waitFor({state:'visible'});if((await take.textContent()).includes('멋져요'))await p.waitForTimeout(800);const box=await take.boundingBox();check(box,'reward button has no box');
   const x=box.x+box.width/2,y=box.y+box.height/2;
   check(await p.evaluate(({x,y})=>!!document.elementFromPoint(x,y)?.closest('.rc-take'),{x,y}),'reward button centre is obstructed');
   await p.mouse.click(x,y);await p.waitForTimeout(1200);continue;
  }
  if(i>8&&!(await p.locator('.rc-layer').count()))return;
  await p.waitForTimeout(250);
 }
 throw Error('reward card did not finish');
}
// 2026-12-01부터 S01~S04·S08~S10은 활동 앞에 「내 예상」을 먼저 고른다.
async function guess(p){const g=p.locator('.pre-guess .choice').first();if(await g.waitFor({timeout:4000}).then(()=>true,()=>false))await tap(g);}
async function next(p,id){
 if(new URL(p.url()).hash==='#world'){await card(p);await tap(p.locator('.map-next-action'));}
 await route(p,id);await guess(p);
}
async function finish(p,id,dir,run){
 const order=maker.makerOrders.find(o=>o.screen===id);
 if(order){
  if(id==='S06')await tap(role(p,'다음'));
  else{await waitFooter(p,'주문 제작');await tap(footer(p));}
  if(id==='S06'){
   // 2026-12-11 S06은 한 가지씩 옮겨 보고 모양 → 고체·액체를 고른다(CarryMission). 자세한 검사는 check-s06-carry.mjs.
   for(const slot of order.slots){await tap(p.locator('.carry-station'));await p.locator('.carry-station.seen').waitFor({timeout:8000});await tap(p.locator(`.carry-choice[data-answer="${slot.shape}"]`));await tap(p.locator(`.carry-choice[data-answer="${slot.accept[0]}"]`));await tap(p.locator('.carry-next'));}
  }else if(id==='S08'){
   // 2026-12-09 S08은 그림 속 관·노즐·펌프를 직접 만진다(PinwheelRig).
   await tap(p.locator('.s08-tube[aria-label^="관 B"]'));await tap(p.locator('.s08-arm'));
  }else for(const slot of order.slots){
   const choice=slot.choices.find(c=>slot.accept.includes(c.id));
   const row=p.locator('.maker-choice-row').filter({hasText:slot.label});
   await tap(row.getByRole('button',{name:choice.label,exact:true}));
   await tap(p.locator('.maker-socket').filter({hasText:slot.label}));
  }
  if(id!=='S06')await tap(id==='S08'?p.locator('.s08-grab[aria-label^="펌프"]'):role(p,order.trial));
  // 2026-12-22 까닭을 묻는 자리(지붕)는 다른 재료도 같은 조건으로 시험해 본 뒤에야 전달할 수 있고, 시험에서 본 까닭을 골라야 한다.
  const why=id==='S06'||id==='S08'?null:order.slots.find(s=>s.why);
  if(why){
   const row=p.locator('.maker-choice-row').filter({hasText:why.label}),socket=p.locator('.maker-socket').filter({hasText:why.label}),fit=async c=>{await tap(row.getByRole('button',{name:c.label,exact:true}));await tap(socket);};
   for(const c of why.choices.filter(c=>!why.accept.includes(c.id))){await p.locator('.maker-scene.trial-pass').waitFor({timeout:8000});await fit(c);await tap(role(p,order.trial));await p.locator('.maker-scene.trial-fail').waitFor({timeout:8000});}
   await fit(why.choices.find(c=>why.accept.includes(c.id)));
  }
  await tap(p.locator('.maker-deliver'));
  if(why){await p.waitForTimeout(500);await tap(p.locator('.maker-reason-dialog .choice').filter({hasText:why.why.answer}));}
  await screenshot(p,dir,id+'-maker');
 }
 await waitFooter(p,'새 의뢰');await tap(footer(p));
 const list=t.challengesFor(id);
 for(let i=0;i<list.length;i++){
  const c=list[i];await p.waitForFunction(title=>document.querySelector('#challenge-title')?.textContent===title,c.title);
  const label=id=>c.options.find(o=>o.id===id).label;
  if(id==='S01'&&i===0){
   await tap(p.locator('.challenge-options .choice').filter({hasText:label('color')}));
   await p.locator('.challenge-feedback.retry').waitFor();check(!(await saved(p)).challengeResults.some(r=>r.id===c.id),'wrong challenge was credited');
   await p.waitForTimeout(500); // 틀린 뒤 450ms는 보기를 받지 않는다(ChallengePanel select)
   // 2026-12-26 틀리면 보기가 닫히고 「1 직접 탐구」를 다녀와야 열린다.
   check(await p.locator('.transfer-workspace.is-shut').count()===1,'challenge options stay open after a wrong answer');
   await tap(p.getByRole('button',{name:'1 직접 탐구'}));await tap(p.getByRole('button',{name:/새 의뢰/}).first());
   await p.waitForFunction(title=>document.querySelector('#challenge-title')?.textContent===title,c.title);
  }
  if(await p.locator('.concept-brief').count())await tap(p.getByRole('button',{name:'문제 풀기',exact:true})); // 2026-12-07 S02-a 개념 팝업 닫기
  if(c.mode==='classify'){
   for(const a of c.answer){const [token,slot]=a.split(':');await tap(p.locator('.challenge-classify .drag-token').filter({hasText:label(token)}));await tap(p.locator('.challenge-classify [data-drop-slot="'+slot+'"]'));}
  }else if(c.mode==='sequence'){ // 2026-12-09 카드를 번호 칸에 놓는다
   for(const [i,a] of c.answer.entries()){await tap(p.locator('.challenge-sequence .drag-token').filter({hasText:label(a)}));await tap(p.locator('.challenge-sequence [data-drop-slot="'+i+'"]'));}
  }else{
   if(await p.locator('.marble-bowl').count()){await tap(p.locator('.marble-bowl'));await p.locator('.challenge-options').waitFor();} // S05-a: 쇠구슬을 옮겨야 보기가 나온다
   const hands={'S01-d':['얇은 날','glass'],'S06-a':['길쭉한 용기','cup'],'S09-e':['고무 마개','cannon']}[c.id]; // 2026-12-25 손으로 푸는 새 의뢰: 해 본 행동이 답
   if(hands){await tap(p.locator('.hands-on-lab .drag-token').filter({hasText:hands[0]}));await tap(p.locator(`.hands-on-lab [data-drop-slot="${hands[1]}"]`));if(c.id==='S09-e')await tap(p.locator('.hands-on-lab .lab-pump'));}
   else for(const a of c.answer)await tap(p.locator('.challenge-options .choice').filter({hasText:label(a)}));
  }
  await p.locator('.challenge-feedback.success').waitFor();
  // S01·S02·S06은 정답 설명을 남겨 두고 「다음 의뢰로」를 눌러야 넘어간다(ChallengePanel manualAdvance).
  if((id==='S01'||id==='S02'||id==='S06')&&i<list.length-1){
   if(i===0){await p.waitForTimeout(3000);check(await p.locator('#challenge-title').textContent()===c.title,'correct answer advanced automatically');await screenshot(p,dir,id+'-feedback-wait');}
   await waitFooter(p,'다음 의뢰');await tap(footer(p));
  }
 }
 if(id==='S06'){await waitFooter(p,'적용 의뢰 마무리');await tap(footer(p));await p.locator('.transfer-complete').waitFor();}
 await waitFooter(p,'개념 보고');await tap(footer(p));
 const leave=p.locator('.concept-actions .primary');await leave.waitFor();
 await p.waitForFunction(()=>{const b=document.querySelector('.concept-actions .primary');return b&&!b.disabled;},null,{timeout:30000});
 await tap(leave);
 if(Number(id.slice(1))%2===0)await tap(role(p,/달라진 공방/));
 run.steps.push(id+' complete with requests, concept, reward'+(order?', maker':''));
}
// 물대포 조작 대신 저장값으로 S09 조립(cannonStep 3)·S10 세 가지 일(cannonJobs)과 결론을 끝낸 상태로 다시 연다.
async function cannonDone(p,id){
 await p.evaluate(([k,id,jobs])=>{const s=JSON.parse(localStorage.getItem(k));if(id==='S09'){s.checkpoints.cannonStep=3;s.predictions.cannonConclusion='air';}else{s.checkpoints.cannonJobs=jobs;s.predictions.cannonUseConclusion='amount';} /* 2026-12-25 결론 두 조각 고르기는 check-water-cannon이 본다 */localStorage.setItem(k,JSON.stringify(s));},[KEY,id,m.cannonJobs]);
 await p.reload();await guess(p);
 await p.waitForFunction(()=>{const b=document.querySelector('.activity-footer>button');return b&&!b.disabled;},null,{timeout:15000});
}
async function place(p,material,slot){
 await tap(p.locator('.drag-token').filter({hasText:new RegExp('^'+material)}));
 await tap(p.locator('.drag-board [data-drop-slot="'+slot+'"]'));
}
async function fullFlow(view){
 const [width,height]=view.split('x').map(Number),dir=join(OUT,view);mkdirSync(dir,{recursive:true});
 const run={viewport:view,steps:[],layouts:[],snapshots:{},pageErrors:[],status:'running'};report.runs.push(run);
 const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block',acceptDownloads:true});
 await ctx.addInitScript(k=>sessionStorage.setItem(k,'2d'),VIEW);
 const p=await ctx.newPage();page=p;p.setDefaultTimeout(15000);p.on('pageerror',e=>run.pageErrors.push(e.message));
 const snapshot=async id=>{run.snapshots[id]=await saved(p);await screenshot(p,dir,id);await collectLayout(p,id,run);};
 where=view+' home';console.log(where);
 await p.goto(BASE+'/#home');await tap(role(p,'시작하기'));
 await p.locator('.story-film-intro').waitFor();await screenshot(p,dir,'intro');await tap(p.locator('.story-film-skip'));await route(p,'S01');await guess(p);
 for(const name of ['덮개','우산살','손잡이'])await tap(role(p,name+' 살펴보기'));
 // 세 부분을 본 뒤 「무엇이 보였나 → 그래서 무엇일까」를 고른다(2026-12-25).
 await tap(p.getByRole('button',{name:'부분마다 모습이 달라'}));await tap(p.getByRole('button',{name:'여러 재료로 만든 물체'}));
 await snapshot('S01');await finish(p,'S01',dir,run);await next(p,'S02');
 where=view+' S02';console.log(where);
 for(const [mat,slot] of [['천','canopy'],['금속','frame'],['나무','handle']])await place(p,mat,slot);
 await snapshot('S02');await finish(p,'S02',dir,run);await next(p,'S03');
 where=view+' S03';console.log(where);
 for(const experiment of m.experiments){
  await tap(role(p,new RegExp(m.experimentNames[experiment])));
  for(const sample of m.requiredComparisons[experiment]){
   if((await saved(p)).observations.some(o=>o.id===m.observationId(experiment,sample)))continue;
   const button=p.locator('.sample-simple-run');
   if(await button.isEnabled())await tap(button);
   else throw Error('sample button unexpectedly unavailable');
   await p.locator('.sample-answer-options').waitFor();
   const currentSample=(await p.locator('.experiment-eyebrow').textContent()).trim();
   const current=m.materials.find(x=>m.shortNames[x.id]===currentSample)?.id;
   check(current,'unknown displayed sample '+currentSample);
   if((await saved(p)).observations.length===0){
    const wrong=m.resultFor(experiment,m.materials.find(x=>m.resultFor(experiment,x.id)!==m.resultFor(experiment,current)).id);
    await tap(p.locator('.sample-answer-options .choice').filter({hasText:wrong}));
    await p.locator('.sample-feedback.retry').waitFor();check((await saved(p)).observations.length===0,'wrong observation credited');
    // 2026-12-26 틀리면 두 보기가 닫히고 「다시 실험 보기」로 다시 보면 열린다.
    check(await p.locator('.sample-answer-options .choice:disabled').count()===2,'S03 options stay open after a wrong answer');
    await tap(role(p,/다시 실험 보기/));await p.locator('.sample-answer-options .choice:not(:disabled)').first().waitFor();
   }
   await tap(p.locator('.sample-answer-options .choice').filter({hasText:m.resultFor(experiment,current)}));
   await p.waitForTimeout(2000);
  }
 }
 check(m.canCompleteInvestigation(await saved(p),'S03'),'required observations missing');
 await snapshot('S03');await finish(p,'S03',dir,run);await next(p,'S04');
 where=view+' S04';console.log(where);
 for(const [mat,slot,property] of [['투명 플라스틱','window','빛이 통과한다'],['부드러운 고무','bumper','눌렸다가 돌아온다']]){
  await place(p,mat,slot);await tap(p.locator('.property-choices .choice').filter({hasText:property}));
 }
 await snapshot('S04');await finish(p,'S04',dir,run);await next(p,'S05');
 where=view+' S05';console.log(where);
 await tap(p.locator('.prediction-inline .choice').filter({hasText:'용기에 맞춰 달라질 것 같아'}));
 // 2026-12-25 새 의뢰 CSS(.lab-vessel)가 새어 S05 용기 테두리가 칸 밖(화면 아래)으로 밀린 적이 있다.
 check(await p.locator('.matter-lab .lab-vessel').evaluateAll(vs=>vs.length===3&&vs.every(v=>{const o=v.querySelector('.vessel-outline'),a=v.getBoundingClientRect(),b=o?.getBoundingClientRect();return !!b&&b.width>8&&b.height>8&&b.left>=a.left-2&&b.right<=a.right+2&&b.top>=a.top-2&&b.bottom<=a.bottom+2;})),'S05 vessel outline outside its cell');
  // 2026-12-25 다음 용기 점선(안쪽 6px)이 「옮겨 보기」 글자를 지나간 적이 있다. 이름표 글자는 점선 위에 있어야 한다.
  check(await p.locator('.matter-lab .lab-vessel[data-next-action=true]').evaluateAll(vs=>vs.every(v=>{const r=document.createRange();r.selectNodeContents(v.querySelector('.vessel-label'));return r.getBoundingClientRect().bottom<=v.getBoundingClientRect().bottom-6;})),'S05 next-vessel dashed outline crosses its label');
 for(const name of ['처음 컵','넓은 용기','길쭉한 용기'])await tap(role(p,name+'에 나무토막 옮기기'));
 await tap(role(p,'용기 모양대로 나무토막이 변했어.'));check(!m.canCompleteInvestigation(await saved(p),'S05'),'wrong solid conclusion accepted');
 check(await p.locator('.stage-conclusion-options .choice:disabled').count()===2,'S05 options stay open after a wrong answer');await tap(role(p,'넓은 용기에 나무토막 옮기기')); // 2026-12-26 용기를 다시 눌러야 열린다
 await tap(role(p,'나무토막의 모양과 크기는 그대로야.'));
 await snapshot('S05');await finish(p,'S05',dir,run);await next(p,'S06');
 where=view+' S06';console.log(where);
 await tap(p.locator('.prediction-inline .choice').filter({hasText:'모양은 달라지고 양은 같을'}));
 await tap(role(p,'물 붓기'));await p.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).checkpoints.liquidStep===3,KEY,{timeout:30000});
 check(await p.locator('.water-balance').textContent().then(s=>s.includes('흘리거나 더하지')),'no no-spill condition');
 await tap(p.locator('.stage-conclusion-options .choice').filter({hasText:'물의 양도 달라져'}));
 check(!m.canCompleteInvestigation(await saved(p),'S06'),'wrong liquid conclusion accepted');
 check(await p.locator('.stage-conclusion-options .choice:disabled').count()===2,'S06 options stay open after a wrong answer'); // 2026-12-26 「물 다시 옮겨 보기」로 다시 부어야 열린다
 await tap(role(p,'물 다시 옮겨 보기'));await tap(role(p,'물 붓기'));await p.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).checkpoints.liquidStep===3,KEY,{timeout:30000});
 await tap(p.locator('.stage-conclusion-options .choice').filter({hasText:'물의 양은 같아'}));
 await tap(role(p,'모래 붓기 시작'));
 await tap(role(p,'고체야'));
 await snapshot('S06');await finish(p,'S06',dir,run);await next(p,'S07');
 where=view+' S07';console.log(where);
 // 2026-12 S07: 마른 휴지 → 예상 → 컵 넣기 → 휴지가 어떻게 됐는지 고르기. 한 단계 뒤 450ms 안의 두 번째 누름은 무시한다(Air doubleTap).
 const pause=()=>p.waitForTimeout(500),pick=text=>tap(p.locator('.stage-conclusion-options .choice').filter({hasText:text}));
 const s07=async wrong=>{
  await tap(role(p,'마른 휴지 먼저 확인'));await pause();await pick('안 젖을 것 같아');await pause();await tap(role(p,'컵을 물속에 넣기'));
  await p.locator('.stage-conclusion-options .choice').filter({hasText:'마른 채 그대로야'}).waitFor();
  if(wrong){await pick('물에 젖었어');await p.locator('.sample-feedback.retry').waitFor();check(!(await saved(p)).checkpoints.closed,'wet tissue answer credited');await pause();
   // 2026-12-26 틀리면 두 보기가 닫히고 「다시 해 보기」로 다시 해야 열린다.
   check(await p.locator('.stage-conclusion-options .choice:disabled').count()===2,'S07 options stay open after a wrong answer');await tap(role(p,'다시 해 보기'));await pause();return s07(false);}
  await pick('마른 채 그대로야');await p.locator('.evidence-card').waitFor();await pause();
 };
 await s07(true);await tap(role(p,'다시 해 보기'));
 check(!(await p.locator('.air-cup').getAttribute('class')).includes('submerged'),'S07 cup did not reset');
 await s07(false);
 await snapshot('S07');await finish(p,'S07',dir,run);await next(p,'S08');
 where=view+' S08';console.log(where);
 await tap(role(p,'컵 살짝 기울이기'));await p.locator('.stage-conclusion-options').waitFor();
 await tap(role(p,'컵을 더 깊게 넣었어요'));check(!(await saved(p)).checkpoints.airCompared,'wrong depth explanation credited');
 await tap(role(p,'공기가 빠져나간 자리에 물이 들어왔어요'));
 await p.waitForTimeout(500);await tap(role(p,'같은 조건으로 다시 실험하기'));
 check(!(await p.locator('.air-cup').getAttribute('class')).includes('vented'),'vent did not reset');
 check((await p.locator('.air-cup').getAttribute('class')).includes('submerged'),'same depth not preserved');
 await screenshot(p,dir,'S08-retry-closed');await tap(role(p,'컵 살짝 기울이기'));
 await tap(role(p,'공기가 빠져나간 자리에 물이 들어왔어요'));
 for(let i=0;i<3;i++)await tap(role(p,/펌프를 세 번/));
 await snapshot('S08');await finish(p,'S08',dir,run);await next(p,'S09');
 // 2026-12-11 S09·S10은 공기 물대포. 조작 검사는 tools/check-water-cannon.mjs가 맡고, 여기서는 끝낸 상태로 넣어 새 의뢰·보고서·인증서 흐름을 잇는다.
 where=view+' S09 (cannon built by save)';console.log(where);
 await cannonDone(p,'S09');await snapshot('S09');await finish(p,'S09',dir,run);await next(p,'S10');
 where=view+' S10 (cannon jobs by save)';console.log(where);
 await cannonDone(p,'S10');
 await snapshot('S10');await finish(p,'S10',dir,run);await card(p);await tap(p.locator('.map-next-action'));
 where=view+' core';console.log(where);
 await tap(role(p,'연구 보고서 전달하기 →'));await p.locator('.core-step').waitFor();await collectLayout(p,'core',run);await screenshot(p,dir,'core');
 await tap(p.locator('.core-step')); // 한 번 누르면 코어가 끝까지 찬다(끌어 올려도 된다).
 await p.waitForFunction(()=>location.hash.includes('/ending')||location.hash.includes('/certificate'));
 if(new URL(p.url()).hash.includes('ending')){await screenshot(p,dir,'ending');await tap(role(p,'연출 건너뛰기 →'));}
 await p.locator('.story-film-outro').waitFor();await screenshot(p,dir,'outro');await tap(p.locator('.story-film-skip'));await card(p);await p.locator('#certificate').waitFor();
 await screenshot(p,dir,'certificate');await collectLayout(p,'certificate',run);
 writeFileSync(join(OUT,'pending-'+view+'.json'),JSON.stringify({final:await saved(p),snapshots:run.snapshots}));
 const [download]=await Promise.all([p.waitForEvent('download',{timeout:30000}),tap(role(p,'PNG 저장'))]);await download.saveAs(join(dir,'certificate-export.png'));
 const png=readFileSync(join(dir,'certificate-export.png'));check(png.readUInt32BE(16)===2400&&png.readUInt32BE(20)===1697,'PNG dimensions');
 await p.evaluate(()=>{window.__qaPrinted=false;window.print=()=>{window.__qaPrinted=true;};});await tap(role(p,'인증서 인쇄 / PDF 저장'));check(await p.evaluate(()=>window.__qaPrinted),'print control did not call print');
 const pdf=await p.pdf({path:join(dir,'certificate.pdf'),preferCSSPageSize:true,printBackground:true});
 check((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length===1,'certificate not one PDF page');
 const final=await saved(p);check(final.completedScreens.length===10&&final.challengeResults.length===t.challenges.length&&final.evidence.length===5&&final.coreComplete&&final.completionArchive.length===1,'final student progress incomplete');
 check(Object.keys(final.deliveries).length===3,'three maker deliveries missing');
 await p.reload();await p.locator('#certificate').waitFor();check(!(await p.locator('.story-film-outro').count()),'outro repeated after reload');
 check(run.pageErrors.length===0,'page errors: '+run.pageErrors.join(','));
 run.final={completed:final.completedScreens.length,challenges:final.challengeResults.length,evidence:final.evidence.length,observations:final.observations.length,deliveries:Object.keys(final.deliveries).length,archives:final.completionArchive.length,png:'2400x1697',pdfPages:1};run.status='PASS';
 writeFileSync(join(dir,'report.json'),JSON.stringify(run,null,2));await ctx.close();return {final,snapshots:run.snapshots};
}
async function seeded(save,hash,options={}){
 const ctx=await browser.newContext({viewport:{width:1024,height:768},serviceWorkers:'block',...options});
 await ctx.addInitScript(a=>{if(!localStorage.getItem(a.key))localStorage.setItem(a.key,JSON.stringify(a.save));sessionStorage.setItem(a.view,'2d');},{key:KEY,save,view:VIEW});
 const p=await ctx.newPage();page=p;p.on('pageerror',e=>report.errors.push(e.message));await p.goto(BASE+'/#'+hash);return {ctx,p};
}
async function regressions(data){
 let ctx,p;
 where='ready experiment controls and 3D fallback';console.log(where);
 let ready=await seeded(data.snapshots.S03,'S03');const layout={layouts:[]};
 for(const experiment of m.experiments){await tap(role(ready.p,new RegExp(m.experimentNames[experiment])));await collectLayout(ready.p,'S03 '+experiment,layout);}
 await screenshot(ready.p,OUT,'ready-experiment-1024');
 await tap(role(ready.p,'3D 시험 길로 하기'));await ready.p.waitForFunction(()=>document.querySelector('.run-stage')?.dataset.runReady==='true',null,{timeout:30000});
 await tap(role(ready.p,'기존 방식으로 하기'));await ready.p.locator('.sample-simple-run').waitFor();
 report.regressions.push({readyControls:layout.layouts,threeDFallback:'visible mode buttons returned to 2D'});await ready.ctx.close();
 where='keyboard core';console.log(where);
 const core=structuredClone(data.final);core.coreComplete=false;core.completionArchive=[];core.lastPhase='core';
 ({ctx,p}=await seeded(core,'S10/core'));await p.locator('.core-step').waitFor();await p.locator('.core-step').focus();
 await p.keyboard.press('Enter');await p.waitForFunction(()=>location.hash.includes('ending'));check((await saved(p)).coreComplete,'keyboard core incomplete');
 report.regressions.push('core restored with one Enter');await ctx.close();
 where='slow connection and resume';console.log(where);
 const mid=data.snapshots.S06;({ctx,p}=await seeded(mid,'home'));const cdp=await ctx.newCDPSession(p);
 await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:450,downloadThroughput:180*1024,uploadThroughput:80*1024,connectionType:'cellular3g'});
 await p.reload();await tap(role(p,'이어 하기'));await route(p,'S06');await p.locator('.liquid-stage').waitFor();
 const resumed=await saved(p);check(resumed.checkpoints.liquidStep===3&&resumed.checkpoints.sand&&resumed.predictions.sandConclusion==='solid','stable liquid/sand progress lost');
 check(JSON.stringify(resumed.observations)===JSON.stringify(mid.observations),'resume changed observations');
 await screenshot(p,OUT,'slow-resume');report.regressions.push('450ms latency / 180KiB/s cold reload, home Continue restored S06 stable return and sand record');await ctx.close();
 where='offline cache and saved observation';console.log(where);
 ({ctx,p}=await seeded(data.final,'S03',{serviceWorkers:'allow'}));
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:60000});
 const cacheInfo=await p.evaluate(async()=>{const names=(await caches.keys()).filter(n=>n.startsWith('material-workshop-offline-'));const c=await caches.open(names[0]);return {name:names[0],files:(await c.keys()).length,status:document.querySelector('.offline-status')?.textContent};});
 // 띄운 빌드의 sw.js를 읽는다(작업 폴더의 dist는 다른 세션이 다시 빌드할 수 있다).
 const offlineFiles=JSON.parse((await (await fetch(BASE+'/sw.js')).text()).match(/^const FILES=(\[.*\]);$/m)[1]);
 check(cacheInfo.files===offlineFiles.length,'offline cache incomplete: '+cacheInfo.files+' / '+offlineFiles.length);check(cacheInfo.status?.includes('준비'),'offline readiness not announced');
 await screenshot(p,OUT,'offline-ready');await ctx.setOffline(true);
 const sandTexture=await p.evaluate(async()=>{
  const response=await fetch('/assets/generated/sand-quartz.webp');
  return response.ok&&response.headers.get('content-type')?.includes('image/webp')&&(await response.blob()).size>0;
 });
 check(sandTexture,'offline sand texture unavailable');
 const models=await p.evaluate(async()=>Promise.all(['umbrella','box'].map(async model=>{const r=await fetch('/assets/models/'+model+'.glb?v=qa');const bytes=new Uint8Array(await r.arrayBuffer());return {model,status:r.status,bytes:bytes.length,magic:String.fromCharCode(...bytes.slice(0,4))};})));
 check(models.every(model=>model.status===200&&model.bytes>12&&model.magic==='glTF'),'offline versioned GLB failed');
 const unknownQueryBlocked=await p.evaluate(async()=>{try{await fetch('/assets/models/box.glb?unreviewed=1');return false;}catch{return true;}});check(unknownQueryBlocked,'unreviewed model query was cached');
 await p.goto(BASE+'/#S03');await p.locator('.experiment-tabs').waitFor();
 await tap(role(p,/누르고 놓기/));await tap(role(p,/다른 재료도 시험하기/));await tap(p.locator('.modal .choice').filter({hasText:'나무'}));
 await p.locator('.sample-answer-options').waitFor();await tap(p.locator('.sample-answer-options .choice').filter({hasText:m.resultFor('compression_recovery','wood_raw')}));
 const obs=m.observationId('compression_recovery','wood_raw');check((await saved(p)).observations.some(o=>o.id===obs),'offline observation not stored');
 await p.reload();await p.locator('.experiment-tabs').waitFor();check((await saved(p)).observations.some(o=>o.id===obs),'offline reload lost record');
 const range=await p.evaluate(async()=>{const r=await fetch('/assets/concepts/S03.mp4',{headers:{Range:'bytes=0-99'}});return {status:r.status,bytes:(await r.arrayBuffer()).byteLength};});check(range.status===206&&range.bytes===100,'offline media Range failed');
 await screenshot(p,OUT,'offline-reload');report.regressions.push({offline:cacheInfo,models,unknownQueryBlocked,range,recordPersisted:true});await ctx.close();
}
try{
 browser=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});
 let data;if(process.argv[4]==='regressions')data=JSON.parse(readFileSync(join(OUT,'student-'+views[0]+'.json'),'utf8'));else for(const view of views){data=await fullFlow(view);writeFileSync(join(OUT,'student-'+view+'.json'),JSON.stringify(data));}
 await regressions(data);report.status=report.errors.length?'FAIL':'PASS';
}catch(e){report.status='FAIL';for(const r of report.runs)if(r.status==='running')r.status='FAIL';report.errors.push(String(e.stack||e));if(page&&!page.isClosed())await page.screenshot({path:join(OUT,'failure.png')}).catch(()=>{});}
finally{if(browser)await browser.close();writeFileSync(join(OUT,'report.json'),JSON.stringify(report,null,2));}
console.log(JSON.stringify({status:report.status,runs:report.runs.map(r=>({viewport:r.viewport,status:r.status,final:r.final,pageErrors:r.pageErrors})),regressions:report.regressions,errors:report.errors},null,2));
process.exitCode=report.status==='PASS'?0:1;
