// 2026-12-09 S08 주문 제작 직접 조작 확인(소리 없음). 사용: node check.mjs [폴더 이름]
import {createRequire} from 'node:module';import {createServer} from 'vite';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const KEY='material-workshop-mission.student.v1',OUT='.tmp/s08-maker/'+(process.argv[2]||'after'),PORT=5482;
const ssr=await createServer({server:{middlewareMode:true},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'});
const m=await ssr.ssrLoadModule('/src/domain/model.ts');
const seed=JSON.parse(JSON.stringify(m.demoSave(m.freshSave().settings)).replaceAll('"demo"','"student"'));seed.settings.muted=true;delete seed.deliveries.S08;delete seed.makerDrafts?.S08;await ssr.close();
const dev=await createServer({server:{host:'127.0.0.1',port:PORT,strictPort:true,watch:null,hmr:false},logLevel:'error'});await dev.listen();
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});const log=[],fails=[];
const ok=(cond,what)=>{if(!cond)fails.push(what);return cond;};
async function open(w,h,extra={}){
 const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:true,serviceWorkers:'block',...extra.ctx});
 const s=JSON.parse(JSON.stringify(seed));if(extra.reduced)s.settings.reducedMotion=true;
 await ctx.addInitScript(({KEY,s})=>{if(!localStorage.getItem(KEY))localStorage.setItem(KEY,JSON.stringify(s));},{KEY,s});
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',c=>{if(c.type()==='error')errors.push(c.text().slice(0,200));});
 await p.goto(`http://127.0.0.1:${PORT}/#S08`);await p.waitForTimeout(1500);
 await p.locator('.learning-rail button[aria-label*="주문 제작"]').click();await p.locator('.s08-rig').waitFor();await p.locator('.s08-3d[data-turn]').waitFor({timeout:8000}).catch(()=>{});await p.waitForTimeout(1200);
 const tag=`${w}${extra.tag||''}`;
 const st=()=>p.evaluate(KEY=>{const sv=JSON.parse(localStorage.getItem(KEY)),sc=document.querySelector('.maker-scene');return {parts:sc.dataset.parts,cls:sc.className.replace('maker-scene','').trim(),touch:document.querySelector('.s08-rig').dataset.touch,guide:document.querySelector('.next-step')?.innerText,draft:sv.makerDrafts?.S08,delivery:sv.deliveries?.S08,marks:[...document.querySelectorAll('.s08-mark text')].map(t=>t.textContent),turn:document.querySelector('.s08-3d')?.dataset.turn,buttons:[...document.querySelectorAll('.maker-mission button')].map(b=>b.innerText)};},KEY);
 const shot=async n=>{await p.screenshot({path:`${OUT}/${tag}-${n}.png`});const s=await st();log.push({tag,step:n,...s});return s;};
 const box=async sel=>{const b=await p.locator(sel).boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2,w:b.width,h:b.height};};
 // viewBox(500×260) 좌표를 화면 좌표로
 const pt=(x,y)=>p.evaluate(([x,y])=>{const q=new DOMPoint(x,y).matrixTransform(document.querySelector('.s08-rig').getScreenCTM());return {x:q.x,y:q.y};},[x,y]);
 const drag=async(from,to)=>{await p.mouse.move(from.x,from.y);await p.mouse.down();for(let i=1;i<=8;i++){await p.mouse.move(from.x+(to.x-from.x)*i/8,from.y+(to.y-from.y)*i/8);await p.waitForTimeout(25);}await p.mouse.up();await p.waitForTimeout(600);};
 // 진짜 터치(pointerType touch) 끌기
 const cdp=await ctx.newCDPSession(p);
 const touchDrag=async(from,to,mid)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:from.x,y:from.y}]});for(let i=1;i<=8;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:from.x+(to.x-from.x)*i/8,y:from.y+(to.y-from.y)*i/8}]});await p.waitForTimeout(25);if(mid&&i===6)await mid();}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(600);};
 const tap=async pos=>{await p.touchscreen.tap(pos.x,pos.y);await p.waitForTimeout(600);};
 const trial=async()=>{await p.locator('.maker-scene.is-testing').waitFor();await p.waitForTimeout(1700);};
 const done=async()=>{await p.locator('.maker-scene.is-testing').waitFor({state:'hidden',timeout:8000});await p.waitForTimeout(700);};
 return {p,ctx,errors,tag,st,shot,box,pt,drag,touchDrag,tap,trial,done};
}
const tube=id=>`.s08-tube[aria-label^="관 ${id}"]`,ARM='.s08-arm',PUMP='.s08-grab[aria-label^="펌프"]';
try{
 for(const [w,h] of [[1280,800],[1024,768],[915,412]]){
  const t=await open(w,h),{p}=t;let s=await t.shot('0-start');
  ok(s.touch==='tube'&&!s.parts,`${w} start: touch ${s.touch} parts ${s.parts}`);
  // 누를 곳 크기(44px 이상)
  const sizes={};for(const [n,sel] of [['tubeA',tube('A')+' .s08-hit'],['tubeB',tube('B')+' .s08-hit'],['arm',ARM+' .s08-hit'],['pump',PUMP+' .s08-hit']]){const b=await t.box(sel);sizes[n]=[Math.round(b.w),Math.round(b.h)];ok(b.w>=44&&b.h>=44,`${w} ${n} hit ${sizes[n]}`);}
  log.push({tag:t.tag,sizes});
  // 관 없이 펌프: 새는 바람만, 시험은 시작하지 않음
  await p.touchscreen.tap((await t.box(PUMP+' .s08-hit')).x,(await t.box(PUMP+' .s08-hit')).y);await p.waitForTimeout(260);await t.shot('0b-leak');s=await t.st();ok(!s.cls.includes('is-testing')&&!s.draft&&await p.locator('.s08-leak').count()===1,`${w} pump without tube started a trial or showed no leak`);await p.waitForTimeout(700);
  // 1) 터치로 관 A(막힌 관)를 끌어 빈자리에. 끄는 중 모습도 찍는다.
  await t.touchDrag(await t.box(tube('A')+' .s08-hit'),await t.pt(132,193),()=>t.shot('1-dragging-tube'));
  s=await t.shot('2-tubeA-fitted');ok(s.parts==='tube-blocked'&&s.draft?.tube==='blocked'&&s.touch==='pump',`${w} tube A drag: ${JSON.stringify(s.draft)} ${s.touch}`);
  // 2) 펌프 누르기(터치 탭) → 막힘
  await t.tap(await t.box(PUMP+' .s08-hit'));await t.trial();await t.shot('3-blocked-testing');await t.done();
  s=await t.shot('4-blocked-result');ok(s.cls.includes('trial-fail')&&s.marks.join()==='막혔어요'&&s.touch==='tube'&&s.draft?.aim==='away',`${w} blocked result: ${s.cls} ${s.marks} ${s.touch} ${JSON.stringify(s.draft)}`);
  // 3) 먼 곳에 놓으면 제자리로: 관 B를 바람개비 쪽에 놓는다 → 그대로
  await t.touchDrag(await t.box(tube('B')+' .s08-hit'),await t.pt(420,200));s=await t.st();ok(s.draft?.tube==='blocked',`${w} far drop changed tube: ${JSON.stringify(s.draft)}`);
  // 4) 관 B는 탭으로 교체
  await t.tap(await t.box(tube('B')+' .s08-hit'));s=await t.shot('5-tubeB-fitted');ok(s.draft?.tube==='open'&&s.touch==='pump',`${w} tube B tap: ${JSON.stringify(s.draft)}`);
  // 5) 펌프(마우스 클릭) → 바람이 위로 빗나감
  await p.locator(PUMP).click();await t.trial();await t.shot('6-away-testing');await t.done();
  s=await t.shot('7-away-result');ok(s.cls.includes('trial-fail')&&s.marks.join()==='빗나갔어요'&&s.touch==='aim',`${w} away result: ${s.cls} ${s.marks} ${s.touch}`);
  // 6) 바람 나오는 곳을 터치로 끌어 날개 쪽으로(끄는 중 모습)
  await t.touchDrag(await t.pt(196,40),await t.pt(262,96),()=>t.shot('8-dragging-arm'));
  s=await t.shot('9-aim-fan');ok(s.draft?.aim==='fan'&&s.touch==='pump',`${w} aim drag: ${JSON.stringify(s.draft)}`);
  // 6b) 마우스 끌기로 위로 올렸다가, 탭으로 다시 날개 쪽
  await t.drag(await t.pt(258,100),await t.pt(200,36));s=await t.st();ok(s.draft?.aim==='away',`${w} aim mouse drag up: ${JSON.stringify(s.draft)}`);
  await t.tap(await t.pt(196,50));s=await t.st();ok(s.draft?.aim==='fan',`${w} aim tap: ${JSON.stringify(s.draft)}`);
  // 7) 펌프 연타 → 한 번만 시험, 성공
  const before=await t.st();const pb=await t.box(PUMP+' .s08-hit');await p.touchscreen.tap(pb.x,pb.y);await p.touchscreen.tap(pb.x,pb.y);await p.touchscreen.tap(pb.x,pb.y);
  await t.trial();await t.shot('10-pass-testing');await t.done();s=await t.shot('11-pass-result');
  ok(s.cls.includes('trial-pass')&&!s.marks.length&&s.buttons.some(b=>b.includes('전달하기')),`${w} pass: ${s.cls} ${s.buttons}`);
  const t1=Number(s.turn);await p.waitForTimeout(500);const t2=Number((await t.st()).turn);ok(t1!==t2,`${w} 3D pinwheel not turning (${t1}→${t2})`);
  // 전달 단추가 그림 속 물건을 가리지 않는지
  const deliver=await p.locator('.maker-deliver').boundingBox(),base=await t.pt(404,229);ok(deliver.x>base.x||deliver.y>base.y,`${w} deliver button over pinwheel base ${JSON.stringify(deliver)} vs ${JSON.stringify(base)}`);
  await p.locator('.maker-deliver').click();await p.waitForTimeout(800);s=await t.shot('12-delivered');
  ok(s.delivery?.parts?.tube==='open'&&s.delivery?.parts?.aim==='fan'&&s.delivery.attempts===3,`${w} delivery ${JSON.stringify(s.delivery)}`);
  ok(!t.errors.length,`${w} errors ${t.errors.join(' | ')}`);log.push({tag:t.tag,errors:t.errors});await t.ctx.close();
 }
 // 키보드만으로: Tab으로 옮기고 Enter·Space로 끝까지
 {const t=await open(1024,768,{tag:'-keys'}),{p}=t;
  const focusTo=async label=>{for(let i=0;i<40;i++){await p.keyboard.press('Tab');if((await p.evaluate(()=>document.activeElement?.getAttribute('aria-label')||document.activeElement?.innerText||''))?.startsWith(label))return true;}return false;};
  ok(await focusTo('관 B'),'keys: cannot reach 관 B');await t.shot('0-focus-tube');await p.keyboard.press('Enter');await p.waitForTimeout(600);
  ok(await focusTo('바람 나오는 곳'),'keys: cannot reach 바람 나오는 곳');await p.keyboard.press(' ');await p.waitForTimeout(600);await t.shot('1-focus-arm');
  ok(await focusTo('펌프'),'keys: cannot reach 펌프');await t.shot('2-focus-pump');await p.keyboard.press('Enter');await t.trial();await t.done();
  ok(await focusTo('바람이에게 전달하기'),'keys: cannot reach deliver');await p.keyboard.press('Enter');await p.waitForTimeout(800);const s=await t.shot('3-delivered');
  ok(s.delivery?.parts?.tube==='open'&&s.delivery?.parts?.aim==='fan'&&s.delivery.attempts===1,`keys delivery ${JSON.stringify(s.delivery)}`);ok(!t.errors.length,`keys errors ${t.errors.join(' | ')}`);await t.ctx.close();}
 // 움직임 줄이기: 설정과 OS 둘 다. 결과만 바로 보인다.
 {const t=await open(1280,800,{tag:'-reduced',reduced:true,ctx:{reducedMotion:'reduce'}}),{p}=t;await t.shot('0-start');
  await t.tap(await t.box(tube('A')+' .s08-hit'));await t.tap(await t.box(PUMP+' .s08-hit'));await t.done();let s=await t.shot('1-blocked');ok(s.marks.join()==='막혔어요','reduced: blocked mark missing');
  const anim=await p.evaluate(()=>[...document.querySelectorAll('.s08-rig *')].filter(e=>{const c=getComputedStyle(e);return c.animationName!=='none'||parseFloat(c.transitionDuration)>0;}).length);ok(anim===0,`reduced: ${anim} moving elements`);
  await t.tap(await t.box(tube('B')+' .s08-hit'));await t.tap(await t.box(ARM+' .s08-hit'));await t.tap(await t.box(PUMP+' .s08-hit'));await t.done();s=await t.shot('2-pass');ok(s.cls.includes('trial-pass'),'reduced: no pass');await t.ctx.close();}
 // 같은 부품을 쓰는 다른 작업대(S02)는 그대로인지
 {const ctx=await browser.newContext({viewport:{width:1280,height:800},hasTouch:true,serviceWorkers:'block'});const sv=JSON.parse(JSON.stringify(seed));delete sv.deliveries.S02;
  await ctx.addInitScript(({KEY,s})=>{if(!localStorage.getItem(KEY))localStorage.setItem(KEY,JSON.stringify(s));},{KEY,s:sv});const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(`http://127.0.0.1:${PORT}/#S02`);await p.waitForTimeout(1500);await p.locator('.learning-rail button[aria-label*="주문 제작"]').click();await p.locator('.maker-mission').waitFor();await p.waitForTimeout(800);
  const n=await p.evaluate(()=>({rows:document.querySelectorAll('.maker-choice-row').length,sockets:document.querySelectorAll('.maker-socket').length,actions:[...document.querySelectorAll('.maker-actions button')].map(b=>b.innerText),s08:document.querySelectorAll('.s08-rig').length}));
  ok(n.rows===2&&n.sockets===2&&n.actions.length===2&&n.s08===0,`S02 bench changed ${JSON.stringify(n)}`);
  await p.getByRole('button',{name:'플라스틱 판'}).click();await p.waitForTimeout(600);await p.locator('.maker-socket[data-slot=roof]').click();await p.waitForTimeout(600);await p.getByRole('button',{name:'금속 막대'}).click();await p.waitForTimeout(600);await p.locator('.maker-socket[data-slot=support]').click({force:true});await p.waitForTimeout(600);
  await p.getByRole('button',{name:'비와 받침 시험'}).click();await p.locator('.maker-deliver').waitFor({timeout:8000});await p.screenshot({path:`${OUT}/S02-pass.png`});log.push({tag:'S02',...n,errors});ok(!errors.length,'S02 errors '+errors.join('|'));await ctx.close();}
 // WebGL 없이: 그림 바람개비가 나오는 대체 길
 {const b2=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disable-gpu','--disable-3d-apis']});const real=browser.newContext.bind(browser);browser.newContext=b2.newContext.bind(b2);
  try{const t=await open(1280,800,{tag:'-nogl'}),{p}=t;await t.tap(await t.box(tube('B')+' .s08-hit'));await t.tap(await t.box(ARM+' .s08-hit'));await t.tap(await t.box(PUMP+' .s08-hit'));await t.trial();const s=await t.shot('0-pass-testing');
   ok(await p.locator('.s08-rig image[href*="pinwheel"]').count()===1&&await p.locator('.s08-spin').count()===1,'nogl: picture pinwheel missing or not spinning');await t.ctx.close();}finally{browser.newContext=real;await b2.close();}}
}catch(e){fails.push('EXCEPTION '+String(e.stack||e).slice(0,900));}
finally{await browser.close();await dev.close();}
console.log(JSON.stringify(log,null,1));console.log(fails.length?'FAILS:\n'+fails.join('\n'):'ALL OK');
