// 지도 「활동 시작」 검사: 모든 공방(0~5)에서 버튼을 누르면 바로 들어가지 않고
// 연구원이 지도에서 문까지 걸어간 뒤에 활동으로 들어가는지 본다. 주소를 주면 그 주소를, 없으면 임시 개발 서버를 쓴다.
import {createRequire} from 'node:module';import {createServer} from 'vite';import {mkdirSync} from 'node:fs';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const KEY='material-workshop-mission.student.v1',OUT=process.env.QA_OUTPUT||'.tmp/map-walk';mkdirSync(OUT,{recursive:true});
const loader=await createServer({server:{middlewareMode:true},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'});
const m=await loader.ssrLoadModule('/src/domain/model.ts'),t=await loader.ssrLoadModule('/src/domain/challenges.ts');await loader.close();
let server=null,BASE=process.argv[2];
if(!BASE){server=await createServer({server:{host:'127.0.0.1',port:5411,strictPort:true},logLevel:'error'});await server.listen();BASE='http://127.0.0.1:5411';}
function fixture(done){
 const s=m.demoSave(m.freshSave().settings);s.origin='student';s.settings={...s.settings,muted:true,reducedMotion:false};
 s.observations=s.observations.map(o=>({...o,origin:'student'}));s.evidence=s.evidence.slice(0,done).map(e=>({...e,origin:'student'}));
 s.completedScreens=m.stages.slice(0,done).flatMap(stage=>stage.screens);s.lastRoute='world';s.lastPhase='activity';s.resumeActivity=null;s.coreComplete=false;
 s.challengeResults=s.completedScreens.flatMap(id=>t.challengesFor(id).map(c=>({id:c.id,answer:[...c.answer]})));return s;
}
const check=(v,msg)=>{if(!v)throw Error(msg);};
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
try{
 for(const [width,height]of[[1280,800],[1024,768]])for(let done=Number(process.env.FROM||0);done<=5;done++){
  const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block',hasTouch:width===1024});
  await ctx.addInitScript(({KEY,s})=>{if(!localStorage.getItem(KEY))localStorage.setItem(KEY,JSON.stringify(s));},{KEY,s:fixture(done)});
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(BASE+'/#world');await p.locator('.world-page[data-map-ready="true"]').waitFor({timeout:30000});
  const next=p.locator('.map-next-action');await next.waitFor();await p.waitForFunction(()=>!document.querySelector('.map-next-action').disabled,null,{timeout:30000});
  if(done===5){ // 처음 서는 자리가 중앙 코어 문 앞이라, 첫 공방 문까지 갔다가 거기서 출발한다.
   await p.locator('.map-label').first().dispatchEvent('click');await p.waitForFunction(name=>document.querySelector('.map-next-action')?.innerText.includes(name),m.stages[0].name,{timeout:25000});
   await p.locator('.map-guide button').dispatchEvent('click');await p.waitForFunction(()=>document.querySelector('.map-next-action')?.innerText.includes('중앙 코어'),null,{timeout:5000});await p.locator('.map-guide button').dispatchEvent('click');
  }
  const label=(await next.innerText()).trim(),started=Date.now();await next.click();
  await p.waitForTimeout(350);
  check(new URL(p.url()).hash==='#world','entered at once without walking: stage '+done+' → '+p.url()+' label '+label);
  check(await next.isDisabled()&&(await next.innerText()).includes('이동 중'),'button does not show walking: stage '+done);
  await p.screenshot({path:`${OUT}/${width}-stage${done}-walking.png`});
  await p.waitForFunction(()=>location.hash!=='#world',null,{timeout:25000});
  const walked=((Date.now()-started)/1000).toFixed(1),hash=new URL(p.url()).hash;
  check(done===5?hash.startsWith('#S10'):hash==='#'+m.stages[done].screens[0],'wrong destination '+hash+' for stage '+done);
  check(!errors.length,'page errors '+errors.join());
  console.log(`${width}x${height} stage ${done} 「${label.replace(/\s+/g,' ')}」 walked ${walked}s → ${hash}`);await ctx.close();
 }
 console.log('ALL OK');
}finally{await browser.close();await server?.close();}
