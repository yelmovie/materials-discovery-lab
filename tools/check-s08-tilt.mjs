// S08 「컵 살짝 기울이기」 검사: 기울이는 동안 컵이 실제로 기울고 가장자리 기포가 보이는지, 끝나면 곧게 서서 물이 더 들어와 있는지,
// 까닭 고르기·다시 실험·차례 카드(S08-a) 그림까지 화면으로 남긴다. 주소를 주면 그 주소를, 없으면 임시 개발 서버를 쓴다.
import {createRequire} from 'node:module';import {createServer} from 'vite';import {mkdirSync} from 'node:fs';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const KEY='material-workshop-mission.student.v1',OUT=process.env.QA_OUTPUT||'.tmp/s08-tilt';mkdirSync(OUT,{recursive:true});
const loader=await createServer({server:{middlewareMode:true},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'});
const m=await loader.ssrLoadModule('/src/domain/model.ts'),t=await loader.ssrLoadModule('/src/domain/challenges.ts');await loader.close();
let server=null,BASE=process.argv[2];
if(!BASE){server=await createServer({server:{host:'127.0.0.1',port:5412,strictPort:true},logLevel:'error'});await server.listen();BASE='http://127.0.0.1:5412';}
const screens=m.stages.flatMap(s=>s.screens),before=screens.slice(0,screens.indexOf('S08'));
function fixture(){
 const s=m.demoSave(m.freshSave().settings);s.origin='student';s.settings={...s.settings,muted:true,reducedMotion:false};
 s.observations=s.observations.map(o=>({...o,origin:'student'}));s.evidence=s.evidence.map(e=>({...e,origin:'student'}));
 s.completedScreens=before;s.lastRoute='S08';s.lastPhase='activity';s.resumeActivity=null;s.coreComplete=false;
 s.checkpoints={...s.checkpoints,open:null,airCompared:false,inflated:false};
 s.challengeResults=before.flatMap(id=>t.challengesFor(id).map(c=>({id:c.id,answer:[...c.answer]})));return s;
}
const check=(v,msg)=>{if(!v)throw Error(msg);};
const angle=p=>p.locator('.air-cup').evaluate(e=>{const v=getComputedStyle(e).transform;if(v==='none')return 0;const [a,b]=v.slice(7,-1).split(',').map(Number);return Math.round(Math.atan2(b,a)*180/Math.PI);});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
try{
 for(const [width,height,touch]of[[1280,800,false],[1024,768,true],[915,412,true]]){
  const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block',hasTouch:touch});
  await ctx.addInitScript(({KEY,s})=>{if(!localStorage.getItem(KEY))localStorage.setItem(KEY,JSON.stringify(s));},{KEY,s:fixture()});
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(BASE+"/#S08");await p.locator('.prediction-inline .choice').filter({hasText:'물이 들어와 젖을 것 같아'}).click({timeout:30000});await p.locator('.air-cup').waitFor({timeout:30000});
  const tilt=p.getByRole('button',{name:'컵 살짝 기울이기',exact:true});await tilt.waitFor();
  check(!(await p.content()).includes('구멍'),'S08 still says 구멍');
  await p.screenshot({path:`${OUT}/${width}-1-before.png`});
  await tilt.click();
  // 기울어 있는 한가운데(1.1초)에 애니메이션을 멈춰 각도와 기포를 본다. 화면 찍기가 느려도 같은 순간을 본다.
  const pause=ms=>p.evaluate(ms=>document.getAnimations().forEach(a=>{a.pause();a.currentTime=ms;}),ms);
  await pause(1100);const mid=await angle(p);check(mid<=-10,'cup not tilted mid-way: '+mid);
  check(await p.locator('.air-bubbles i').first().isVisible(),'no rim bubbles while tilted');
  await p.screenshot({path:`${OUT}/${width}-2-tilting.png`});await p.evaluate(()=>document.getAnimations().forEach(a=>a.play()));
  await p.locator('.stage-conclusion-options').waitFor();await p.waitForTimeout(1600);
  const end=await angle(p);check(Math.abs(end)<=1,'cup not upright at the end: '+end);
  const water=await p.locator('.air-cup .cup-water').evaluate(e=>e.getBoundingClientRect().height/e.parentElement.getBoundingClientRect().height);check(water>.6,'water did not come in: '+water);
  await p.screenshot({path:`${OUT}/${width}-3-after.png`});
  await p.getByRole('button',{name:'공기가 빠져나간 자리에 물이 들어왔어요'}).click();
  await p.screenshot({path:`${OUT}/${width}-4-pump.png`});
  for(let i=0;i<3;i++)await p.getByRole('button',{name:/펌프를 세 번/}).click();
    await p.waitForTimeout(600);await p.screenshot({path:`${OUT}/${width}-5-done.png`});
  // 차례 놓기 카드(S08-a): 첫 카드가 「컵을 살짝 기울여요」이고 그림이 들어가 있는지 본다.
  await p.getByRole('button',{name:/주문 제작 시작/}).click();await p.getByRole('button',{name:'제작 건너뛰기'}).click();await p.waitForTimeout(800);await p.getByRole('button',{name:'1번 칸'}).waitFor({timeout:15000});check((await p.content()).includes('물속에서 컵을 살짝 기울여요'),'S08-a tilt card missing');
  check(await p.locator('img[src^="data:image/svg"]').count()>=3,'S08-a sequence art missing');await p.waitForTimeout(500);await p.screenshot({path:`${OUT}/${width}-6-cards.png`});
  check(!errors.length,'page errors '+errors.join());
  console.log(`${width}x${height} tilt ${mid}° → ${end}°, water ${(water*100).toFixed(0)}% OK`);await ctx.close();
 }
 console.log('ALL OK');
}finally{await browser.close();await server?.close();}
