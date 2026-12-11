// 새 의뢰 카드 놓기 검사(2026-12-11): 분류(classify) 문제 전부와 차례 놓기(S08-a)를 세 화면 크기에서 실제로 풀며
// 놓은 카드가 칸 안에 카드로 들어가는지, 원래 자리가 빈 흔적이 되는지, 칸 안 카드를 다시 끌거나 눌러 옮길 수 있는지,
// 잘리는 곳과 페이지 오류가 없는지 본다. 주소를 주면 그 주소를, 없으면 임시 개발 서버를 쓴다.
import {createRequire} from 'node:module';import {createServer} from 'vite';import {mkdirSync} from 'node:fs';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const KEY='material-workshop-mission.student.v1',OUT=process.env.QA_OUTPUT||'.tmp/card-moves';mkdirSync(OUT,{recursive:true});
const loader=await createServer({server:{middlewareMode:true},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'});
const m=await loader.ssrLoadModule('/src/domain/model.ts'),t=await loader.ssrLoadModule('/src/domain/challenges.ts');await loader.close();
let server=null,BASE=process.argv[2];
if(!BASE){server=await createServer({server:{host:'127.0.0.1',port:5412,strictPort:true},logLevel:'error'});await server.listen();BASE='http://127.0.0.1:5412';}
const targets=t.challenges.filter(c=>c.mode==='classify'||c.mode==='sequence').filter(c=>!process.env.ONLY||process.env.ONLY.split(',').includes(c.id));
function fixture(c,reduced){
 const s=m.demoSave(m.freshSave().settings);s.origin='student';s.settings={...s.settings,muted:true,reducedMotion:reduced};
 s.observations=s.observations.map(o=>({...o,origin:'student'}));s.evidence=s.evidence.map(e=>({...e,origin:'student'}));s.lastRoute=c.screen;s.lastPhase='activity';s.resumeActivity=c.screen;
 s.challengeResults=t.challenges.filter(x=>x.id!==c.id).map(x=>({id:x.id,answer:[...x.answer]}));return s;
}
const check=(v,msg)=>{if(!v)throw Error(msg);};
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
try{
 for(const [width,height,touch]of[[1280,800,false],[1024,768,true],[915,412,true]])for(const c of targets){
  const tag=`${width}x${height} ${c.id}`,ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block',hasTouch:touch});
  await ctx.addInitScript(({KEY,s})=>{if(!localStorage.getItem(KEY))localStorage.setItem(KEY,JSON.stringify(s));},{KEY,s:fixture(c,width===915)});
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  const shot=name=>p.screenshot({path:`${OUT}/${width}-${c.id}-${name}.png`});
  const press=l=>touch?l.tap():l.click();
  await p.goto(BASE+'/#'+c.screen);await press(p.locator('.learning-rail button[aria-label*="새 의뢰"]'));
  await p.waitForFunction(title=>document.querySelector('#challenge-title')?.textContent===title,c.title,{timeout:20000});
  if(await p.locator('.concept-brief').count())await press(p.getByRole('button',{name:'문제 풀기',exact:true}));
  const label=id=>c.options.find(o=>o.id===id).label;
  // 화면 밖으로 나가거나 칸 밖으로 삐져나온 카드가 없는지
  const fits=async when=>{const bad=await p.evaluate(()=>{const out=[];for(const e of document.querySelectorAll('.challenge-classify .drag-token,.challenge-classify .drop-slot,.challenge-classify .slot-card,.challenge-sequence .drag-token,.challenge-sequence .drop-slot')){const r=e.getBoundingClientRect();if(r.width&&(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1))out.push(e.className+' off screen');}
    for(const e of document.querySelectorAll('.slot-card')){const r=e.getBoundingClientRect(),s=e.closest('.drop-slot').getBoundingClientRect();if(r.left<s.left-1||r.right>s.right+1||r.top<s.top-1||r.bottom>s.bottom+1)out.push('slot-card leaves its slot');}return out;});check(!bad.length,`${tag} ${when}: ${bad.join(', ')}`);};
  if(c.mode==='sequence'){
   await shot('0-start');await fits('start');
   for(const [i,a] of c.answer.entries()){await press(p.locator('.challenge-sequence .drag-token').filter({hasText:label(a)}));await press(p.locator('.challenge-sequence [data-drop-slot="'+i+'"]'));if(i===0){await p.waitForTimeout(300);await shot('1-one');await fits('one placed');}}
  }else{
   const token=id=>p.locator('.challenge-classify .drag-token').filter({hasText:label(id)}),slot=g=>p.locator('.challenge-classify [data-drop-slot="'+g+'"]'),card=id=>p.locator(`.challenge-classify [data-slot-card="${id}"]`);
   check(await p.locator('.drag-board.card-moves').count()===1,tag+': board is not a card-moves board');
   await p.waitForTimeout(1500); // S01-c 연필 조각이 갈라지는 움직임(1.2초)이 끝난 뒤에 잡는다
   await shot('0-start');await fits('start');
   const pairs=c.answer.map(a=>a.split(':')),[first,home]=pairs[0],other=c.groups.find(g=>g.id!==home).id;
   if(touch){await press(token(first));await press(slot(home));}
   else{ // 끌어 놓기: 끄는 동안 제자리 카드가 흐려지고 칸이 켜진다
    const a=await token(first).boundingBox(),b=await slot(home).boundingBox();await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:12});
    check(await p.locator('.drag-ghost.card-ghost').count()===1&&await token(first).evaluate(e=>e.classList.contains('dragging'))&&await slot(home).evaluate(e=>e.classList.contains('drop-target')),tag+': no drag feedback');
    await shot('1-dragging');await p.mouse.up();
   }
   await card(first).waitFor();check(await slot(home).locator('.slot-card').count()===1&&await token(first).evaluate(e=>e.classList.contains('placed')),tag+': card did not move into the slot');
   // 움직임 줄이기를 켠 저장(915 화면)에서는 내려앉는 움직임이 없어야 한다
   check(await card(first).evaluate(e=>getComputedStyle(e).animationName==='none')===(width===915),tag+': settle animation does not follow the reduced-motion setting');
   await p.waitForTimeout(350);await shot('2-one');await fits('one placed');
   // 칸 안의 카드를 다른 칸으로(끌기), 다시 제자리로(눌러서 집고 칸 누르기)
   if(touch){await press(card(first));check(await card(first).evaluate(e=>e.classList.contains('picked')),tag+': slot card not picked by tap');await press(slot(other));}
   else{const a=await card(first).boundingBox(),b=await slot(other).boundingBox();await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:10});await p.mouse.up();}
   check(await slot(other).locator(`[data-slot-card="${first}"]`).count()===1&&await slot(home).locator('.slot-card').count()===0,tag+': slot card did not move to another slot');
   await press(card(first));await press(slot(home));check(await slot(home).locator(`[data-slot-card="${first}"]`).count()===1,tag+': slot card did not come back by tap-tap');
   // 가운데 카드들은 터치 화면에서는 눌러서, 그 밖에는 키보드로 놓는다
   for(const [id,g] of pairs.slice(1,-1)){if(touch){await press(token(id));await press(slot(g));}else{await token(id).focus();await p.keyboard.press('Enter');await slot(g).focus();await p.keyboard.press('Enter');}await card(id).waitFor();}
   await p.waitForTimeout(350);await shot('3-most');await fits('most placed');
   const [last,lastGroup]=pairs[pairs.length-1];await press(token(last));await press(slot(lastGroup));
  }
  await p.locator('.challenge-feedback.success').waitFor({timeout:8000});await shot('4-result');
  check(!errors.length,tag+' page errors '+errors.join());console.log(tag+' ok');await ctx.close();
 }
 console.log('ALL OK');
}finally{await browser.close();await server?.close();}
