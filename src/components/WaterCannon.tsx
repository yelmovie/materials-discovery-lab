// 발명 제작소(S09·S10) 공기 물대포(2026-12-11). S09: 통 → 마개 → 발사를 써 보고, 보고, 고친다. S10: 물대포로 제작소의 세 곳(시든 새싹, 먼지 낀 렌즈, 얼룩진 창문)을 고친다.
// 틀린 후보를 써 보는 것은 화면 상태로만 두고, 도메인에는 맞는 단계(cannon)와 해낸 일(cannonShot)만 보낸다.
// 장치·후보·목표물·제작소 벽은 모두 그림(public/assets/generated/cannon)이고, 움직여야 하는 것(물 높이, 공기 점, 물줄기)만 SVG로 그 위에 그린다.
// S10은 고칠 곳을 누르면 노즐이 그쪽을 겨눈다: 고칠 곳 → 병 속(물·공기만) → 펌프 → 쏘기. 한 번에 한 가지만 빛난다.
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent} from 'react';
import {useGame} from '../state/GameContext';
import {cannonJobs,jobAims,shotOutcome,shotSwap,type Aim,type CannonJob} from '../domain/model';
import {DragBoard} from './DragBoard';
import {shuffled} from '../domain/challenges';
import {Panel,Choice,useActivityGuide} from '../screens/activity-kit';
import {useExperimentPlayback} from './ExperimentPlayback';
import {playSound} from '../services/audio';
import './water-cannon.css';

const ART='/assets/generated/cannon/';
type Candidate={id:string;label:string;ok:boolean;seen:string};
const CONTAINERS:Candidate[]=[
 {id:'paper-box',label:'종이 상자',ok:false,seen:'젖어서 흐물흐물해.'},
 {id:'net-bag',label:'그물 주머니',ok:false,seen:'물이 줄줄 샜어.'},
 {id:'bottle',label:'플라스틱 병',ok:true,seen:'새지 않고 담겼어.'},
];
const STOPPERS:Candidate[]=[
 {id:'stopper-wood',label:'나무 마개',ok:false,seen:'틈으로 공기가 샜어.'},
 {id:'stopper-tissue',label:'휴지 뭉치',ok:false,seen:'젖어서 공기가 샜어.'},
 {id:'stopper-rubber',label:'고무 마개',ok:true,seen:'입구를 꼭 막았어.'},
];
// 관찰 기록 문장은 학생이 고른 두 조각(본 것 → 그래서)으로 완성된다. 첫 항목이 맞는 조각이고, 화면의 차례는 저장마다 섞는다(2026-12-26).
const FIRE_PIECES={seen:['물이 뿜어 나갔으니','물이 병에 그대로 남았으니'],so:['공기가 물을 밀어냈어.','물이 공기를 밀어냈어.']} as const;
const USE_PIECES={seen:['펌프를 많이 누를수록 물이 멀리 갔으니','펌프를 몇 번 눌러도 물이 같은 곳에 떨어졌으니'],so:['공기 양으로 쏘는 힘을 바꿀 수 있어.','물이 많아야만 멀리 쏠 수 있어.']} as const;
// where = 무엇을 볼 때인지 좁혀 묻는 말(예: 높은 창문에 쏠 때). 기록 문장 앞에도 붙는다.
// onMiss가 있으면 틀린 조각을 고를 때 그 자리에서 다시 고르지 않고 부르는 쪽이 다시 실험하게 한다(S10).
function Pieces({pieces,saved,look,onSave,onMiss,where=''}:{pieces:{seen:readonly [string,string];so:readonly [string,string]};saved:boolean;look:string;onSave:()=>void;onMiss?:()=>void;where?:string}){
 const {save}=useGame(),[first,setFirst]=useState(saved),[miss,setMiss]=useState('');
 if(saved)return <div className="evidence-card"><small>관찰 기록 ✓</small><p>{where}{pieces.seen[0]} {pieces.so[0]}</p></div>;
 const options=first?pieces.so:pieces.seen;
 return <div className="wc-pieces" data-next-action="true"><small>{first?`${pieces.seen[0]} 그래서?`:`${where}무엇이 보였나?`}</small>
  <div className="stage-conclusion-options">{shuffled(options,save.design.attemptId+options[0]).map(o=><Choice key={o} selected={miss===o} wrong onClick={()=>{if(o!==options[0]){playSound('retry');if(onMiss)onMiss();else setMiss(o);return;}setMiss('');if(first)onSave();else{setFirst(true);playSound('select');}}}>{o}</Choice>)}</div>
  {miss&&<p className="sample-feedback retry">{look}</p>}</div>;
}
const STEP_NAMES=['통 고르기','마개 고르기','발사'];
// 공기 점: 넣은 횟수만큼 병 위쪽(물 위)에 모인다. spread = 물이 나간 뒤 넓어진 공기 자리까지 퍼진다.
function airDots(count:number,top:number,bottom:number){
 const rows=Math.ceil(count/4),gap=Math.max(6,(bottom-top-10)/Math.max(rows,1));
 return Array.from({length:count},(_,i)=>{const col=i%4,row=Math.floor(i/4);return <circle key={i} className="wc-air-dot" cx={17+col*15+(row%2)*7} cy={top+5+(row+.5)*gap} r={3.4+(i%3)*.8}/>;});
}
const FULL=-96,BOTTLE_H=175; // 병 그림은 가로 80, 세로 175(바닥 y=0). FULL = 병 속 물 높이. 위쪽 빈자리에 공기가 모인다.
// 병 그림 위에 물과 공기 점을 얹는다. 병 그림의 알파를 조금 줄여 가면으로 써서 물이 병 안쪽에만 보인다. tube = 마개에서 내려온 관.
function Bottle({drop=0,air=0,airBottom=FULL,id,tube=false}:{drop?:number;air?:number;airBottom?:number;id:string;tube?:boolean}){
 return <g className="wc-bottle">
  <defs><mask id={id} style={{maskType:'alpha'}}><image href={`${ART}bottle.webp`} x="5" y={-BOTTLE_H+4} width="70" height={BOTTLE_H-9} preserveAspectRatio="none"/></mask></defs>
  <image href={`${ART}bottle.webp`} x="0" y={-BOTTLE_H} width="80" height={BOTTLE_H} preserveAspectRatio="none"/>
  <g mask={`url(#${id})`}><rect className="wc-water" x="-4" y={FULL} width="88" height={-FULL+4} style={{transform:`translateY(${drop}px)`}}/>{airDots(air,-128,airBottom)}</g>
  {tube&&<><path d="M40 -160 V-14" stroke="#6d98a8" strokeWidth="6" strokeLinecap="round" opacity=".55"/><path d="M40 -160 V-14" stroke="#f4fcff" strokeWidth="3" strokeLinecap="round" opacity=".85"/></>}
 </g>;
}
// 호스는 펌프 아래 꼭지에서 마개까지 자리에 맞춰 이어야 해서, 그림과 같은 테두리·초록·빛 세 겹 선으로 그린다.
const Hose=({d}:{d:string})=><g className="wc-hose" fill="none" strokeLinecap="round"><path d={d} stroke="#5a4326" strokeWidth="11"/><path d={d} stroke="#3ea78c" strokeWidth="8"/><path d={d} stroke="#a6e3cf" strokeWidth="2" opacity=".7" transform="translate(-1.6 -1.6)"/></g>;
// 장치 그림을 미리 불러 둬서 단계가 바뀔 때 늦게 뜨지 않게 한다.
const preload=(names:string[])=>{for(const n of names)new Image().src=`${ART}${n}.webp`;};
const press=(run:()=>void,disabled=false)=>({role:'button',tabIndex:disabled?-1:0,'aria-disabled':disabled||undefined,onClick:()=>{if(!disabled)run();},onKeyDown:(e:KeyboardEvent)=>{if((e.key==='Enter'||e.key===' ')&&!disabled){e.preventDefault();run();}}});
function useLater(reduced:boolean){
 const timer=useRef<number|undefined>(undefined);useEffect(()=>()=>window.clearTimeout(timer.current),[]);
 return (ms:number,f:()=>void)=>{window.clearTimeout(timer.current);timer.current=window.setTimeout(f,reduced?Math.min(ms,300):ms);};
}

export function CannonBuild(){
 const {save,dispatch}=useGame(),reduced=save.settings.reducedMotion,saved=save.checkpoints.cannonStep;
 const [view,setView]=useState(Math.min(saved,2)),[placed,setPlaced]=useState<string|null>(null),[run,setRun]=useState<'idle'|'busy'|'seen'>('idle');
 const [tried,setTried]=useState<string[]>([]),[air,setAir]=useState(saved===3?3:0),[fired,setFired]=useState(saved===3),[presses,setPresses]=useState(0);
 useEffect(()=>preload(['workshop-wall','stand','bottle','jug','puddle','riser','nozzle','clip','clip-open','splash']),[]);
 const later=useLater(reduced),list=view===0?CONTAINERS:STOPPERS,cand=list.find(c=>c.id===placed),okSeen=run==='seen'&&!!cand?.ok;
 function place(id:string){if(run==='busy'||view===2)return;setPlaced(id);setRun('idle');}
 // 통에 물 붓기, 마개를 막고 펌프 한 번 누르기. 맞는 후보면 그 단계가 저장된다.
 function tryIt(){
  if(!cand||run!=='idle')return;setRun('busy');setPresses(n=>n+1);playSound(view===0?'pour':'air');
  later(1300,()=>{setRun('seen');if(cand.ok){if(saved===view)dispatch({type:'cannon',step:view===0?'container':'cap'});playSound('record');}else{setTried(t=>t.includes(cand.id)?t:[...t,cand.id]);playSound('retry');}});
 }
 function next(){setView(v=>Math.min(2,v+1));setPlaced(null);setRun('idle');setTried([]);}
 function pump(){
  if(run==='busy')return;
  if(view===1){if(cand)tryIt();return;}
  if(view!==2)return;const n=fired?1:Math.min(3,air+1);setFired(false);setAir(n);setPresses(p=>p+1);playSound('air');
 }
 function release(){if(view!==2||air<3||fired||run==='busy')return;setRun('busy');playSound('pour');later(1400,()=>{setRun('idle');setFired(true);if(saved===2)dispatch({type:'cannon',step:'fire'});playSound('record');});}
 useActivityGuide(view<2?(!placed?(view===0?'통 후보 하나를 받침대로 끌어 놓아요.':'마개 후보 하나를 병 입구로 끌어 놓아요.'):run==='idle'?(view===0?'물통을 눌러 물을 부어 봐요.':'펌프 손잡이를 한 번 눌러 봐요.'):run==='busy'?(view===0?'물이 어떻게 되는지 봐요.':'공기가 어디로 가는지 봐요.'):cand?.ok?(view===0?'「마개 고르기」를 눌러요.':'「발사 준비」를 눌러요.'):(view===0?'다른 통을 받침대에 놓아 봐요.':'다른 마개로 바꿔 봐요.'))
  :run==='busy'?'공기가 모인 곳과 물이 나가는 곳을 봐요.':fired?(save.predictions.cannonConclusion==='air'?'물대포 완성! 넣은 공기가 물을 밀어냈어요.':'물대포 완성! 무엇이 보였는지 골라요.'):air<3?`펌프를 눌러 공기를 넣어요 (${air}/3).`:'집게를 풀어 물을 쏴 봐요!',
  view<2?(!placed?(view===0?'받침대':'병 입구'):run==='idle'?(view===0?'물통':'펌프'):undefined):fired?undefined:air<3?'펌프':'집게');
 useExperimentPlayback({label:'물대포 조립 재생',enabled:saved<3&&run!=='busy',run:async flow=>{
  const wait=(ms:number)=>flow.wait(reduced?250:ms);
  if(saved<1){setView(0);setPlaced('bottle');setRun('busy');playSound('pour');await wait(1000);if(flow.isStopped())return;setRun('seen');dispatch({type:'cannon',step:'container'});await wait(700);if(flow.isStopped())return;}
  if(saved<2){setView(1);setPlaced('stopper-rubber');setRun('busy');setPresses(n=>n+1);playSound('air');await wait(1000);if(flow.isStopped())return;setRun('seen');dispatch({type:'cannon',step:'cap'});await wait(700);if(flow.isStopped())return;}
  setView(2);setPlaced(null);setRun('idle');setFired(false);
  for(let n=1;n<=3;n++){setAir(n);setPresses(p=>p+1);playSound('air');await wait(450);if(flow.isStopped())return;}
  setRun('busy');playSound('pour');await wait(1200);if(flow.isStopped())return;setRun('idle');setFired(true);dispatch({type:'cannon',step:'fire'});
 }});
 // 그림에 놓인 것: 0단계는 고른 통, 1단계부터는 병(고른 마개), 2단계는 고무 마개를 끼운 병.
 const vessel=view===0?placed:'bottle',stopper=view===1?placed:view===2?'stopper-rubber':null,busy=run==='busy';
 const leak=view===1&&run!=='idle'&&!!cand&&!cand.ok,sealed=view===1&&run!=='idle'&&!!cand?.ok;
 // 물 높이는 translateY로 내려서 붓기·쏘기가 CSS 전환으로 움직인다(100 = 빈 병).
 const firing=view===2&&busy,drop=view===0?(run==='idle'?100:0):firing||view===2&&fired?56:0;
 const dots=view===1?(sealed?4:0):view===2?(fired?12:air*4):0;
 const rig=(picked:string|null,put:(slot:string)=>void)=><svg className="wc-rig wc-build" data-step={view} data-run={run} data-fired={fired||undefined} viewBox="0 0 480 300" role="group" aria-label="물대포 조립대">
  <image href={`${ART}workshop-wall.webp`} x="0" y="0" width="480" height="300" preserveAspectRatio="xMidYMax slice"/>
  <image href={`${ART}stand.webp`} x="164" y="255" width="152" height="45" preserveAspectRatio="none"/>
  {view>=1&&<><Hose d="M93 231 C132 236 150 262 172 232 C196 198 168 96 198 62 C214 44 230 62 233 90"/>
   <g className={`wc-grab wc-pump ${view===2&&!fired&&air<3||view===1&&!!cand&&run==='idle'?'is-hint':''}`} {...press(pump,busy||view===1&&!cand)} aria-label={view===2?`펌프 누르기 · 공기 ${air}/3`:'펌프 한 번 누르기'}>
    <rect className="wc-hit" x="34" y="86" width="78" height="180"/>
    <g key={presses} className={presses?'wc-pumped':''}><image href="/assets/generated/air-pump.webp" x="40" y="92" width="64" height="166"/></g>
   </g></>}
  {/* 0단계: 고른 통. 병이면 물이 차는 모습을 보인다. */}
  {vessel&&vessel!=='bottle'&&<image className={`wc-vessel ${run!=='idle'?'is-'+vessel:''}`} href={`${ART}${vessel}.webp`} x="184" y="118" width="112" height="146" preserveAspectRatio="xMidYMax meet"/>}
  {vessel==='bottle'&&<g transform="translate(200 262)"><Bottle id="wc-build-bottle" drop={drop} air={dots} airBottom={view===2&&fired?FULL+56:FULL} tube={view>=1&&!!stopper}/></g>}
  {view===0&&busy&&vessel&&<path className="wc-pour" d={vessel==='bottle'?'M364 86 Q300 60 242 92':'M364 86 Q296 96 242 200'} fill="none" stroke="#3f9dcc" strokeWidth="8" strokeLinecap="round"/>}
  {view===0&&run!=='idle'&&vessel==='net-bag'&&<><path className="wc-drain" d="M228 170 V262 M252 180 V262" fill="none" stroke="#3f9dcc" strokeWidth="5" strokeLinecap="round" strokeDasharray="10 9"/><image className="wc-puddle" href={`${ART}puddle.webp`} x="176" y="268" width="128" height="30" preserveAspectRatio="none"/></>}
  {view===0&&run!=='idle'&&vessel==='paper-box'&&<g className="wc-drip"><path d="M206 266q-5 8 0 11 5-3 0-11z" fill="#3f9dcc"/><path d="M262 268q-5 8 0 11 5-3 0-11z" fill="#3f9dcc"/><image href={`${ART}puddle.webp`} x="194" y="274" width="92" height="22" preserveAspectRatio="none"/></g>}
  {view===0&&<g className={`wc-grab wc-jug ${busy?'is-pouring':''} ${placed&&run==='idle'?'is-hint':''}`} {...press(tryIt,!placed||run!=='idle')} aria-label="물통 기울여 물 붓기">
   <rect className="wc-hit" x="360" y="40" width="104" height="110"/>
   <image href={`${ART}jug.webp`} x="362" y="46" width="100" height="91"/>
  </g>}
  {stopper&&<><image href={`${ART}riser.webp`} x="233" y="33" width="14" height="56" preserveAspectRatio="none"/>
   <image className={`wc-stopper ${leak&&stopper==='stopper-tissue'?'is-soggy':''}`} href={`${ART}${stopper}.webp`} x="224" y="78" width="32" height="30" preserveAspectRatio="xMidYMid meet"/>
   <image href={`${ART}nozzle.webp`} x="240" y="30" width="80" height="22.4"/></>}
  {leak&&<g className="wc-hiss" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeDasharray="7 6"><path d="M222 92 L192 80"/><path d="M222 100 L190 104"/><path d="M258 92 L288 80"/><path d="M258 100 L290 104"/><text x="296" y="94" fill="#c4572b" stroke="none" fontSize="18" fontWeight="800" strokeDasharray="0">쉬익</text></g>}
  {sealed&&<path className="wc-jet wc-dribble" d="M320 42 Q334 46 338 68" fill="none" stroke="#3f9dcc" strokeWidth="5" strokeLinecap="round"/>}
  {view===2&&<g className={`wc-grab wc-clip ${air===3&&!fired&&!busy?'is-hint':''}`} {...press(release,air<3||fired||busy)} aria-label={fired?'집게 풀림':'집게 풀어 쏘기'}>
   <rect className="wc-hit" x="236" y="12" width="64" height="64"/>
   <image href={`${ART}${firing||fired?'clip-open':'clip'}.webp`} x="258" y="36" width="20" height="24" preserveAspectRatio="none"/>
  </g>}
  {(firing||view===2&&fired)&&<><path className="wc-jet" d="M320 41 Q396 0 450 150" fill="none" stroke="#3f9dcc" strokeWidth="8" strokeLinecap="round" pathLength={1}/><image className="wc-splash" href={`${ART}splash.webp`} x="426" y="134" width="46" height="42"/></>}
  {view===0&&<g className={`wc-drop ${picked?'is-awaiting':''} ${placed?'':'is-empty'}`} data-drop-slot="stand" {...press(()=>put('stand'),!picked)} aria-label={picked?'받침대에 놓기':'받침대'}><rect x="180" y="112" width="120" height="152" rx="10"/></g>}
  {view===1&&<g className={`wc-drop ${picked?'is-awaiting':''} ${placed?'':'is-empty'}`} data-drop-slot="mouth" {...press(()=>put('mouth'),!picked)} aria-label={picked?'병 입구에 놓기':'병 입구'}><rect x="204" y="58" width="72" height="60" rx="12"/></g>}
 </svg>;
 // 아직 안 써 본 후보만 다음 차례로 빛낸다(틀린 후보를 다시 권하지 않게).
 const fresh=list.find(c=>!tried.includes(c.id)&&c.id!==placed)?.id;
 const tokens=list.map(c=>({id:c.id,label:c.label+(tried.includes(c.id)?' ✗':''),image:`${ART}${c.id}.webp`,placed:placed===c.id,check:false,next:c.id===fresh}));
 return <div className="activity-grid cannon-stage"><div className="workspace wc-workspace" data-tried={tried.length>0||undefined}>
  {view<2?<DragBoard key={view} variant="cards" guide={!okSeen&&run!=='busy'&&(!placed||run==='seen')} label={view===0?'통을 받침대로 끌어 놓아요.':'마개를 병 입구로 끌어 놓아요.'} tokens={tokens} slots={[{id:view===0?'stand':'mouth',label:view===0?'받침대':'병 입구'}]} onPlace={id=>place(id)} renderTargets={({picked,place:put})=>rig(picked,put)}/>:rig(null,()=>{})}
 </div><div className="tools"><Panel title={view<2?'써 보고 골라요':'펌프로 쏴 봐요'}>
  <ol className="wc-steps">{STEP_NAMES.map((name,i)=><li key={name} className={saved>i?'done':i===view?'current':''}>{i+1}. {name} {saved>i?'✓':''}</li>)}</ol>
  {view<2?<>
   {/* 단추가 기록 위에 있어야 기록이 쌓여도 자리가 그대로다. 기록은 최근 것이 위. */}
   {okSeen?<button className="primary full" data-next-action="true" onClick={next}>{view===0?'마개 고르기':'발사 준비'} →</button>
    :<button className="secondary full" disabled={!placed||run!=='idle'} data-next-action={!!placed&&run==='idle'||undefined} onClick={view===0?tryIt:pump}>{view===0?'물 붓기':'펌프 한 번 누르기'}</button>}
   <ul className="wc-records">{[...tried,...(okSeen&&placed?[placed]:[])].reverse().map(id=>list.find(c=>c.id===id)!).map(c=><li key={c.id} className={c.ok?'ok':'no'}><img src={`${ART}${c.id}.webp`} alt=""/><span><b>{c.label} {c.ok?'✓':'✗'}</b>{c.seen}</span></li>)}</ul>
  </>:<>
   {fired?<Pieces pieces={FIRE_PIECES} saved={save.predictions.cannonConclusion==='air'} look="집게를 푼 순간 병 속을 다시 떠올려 봐요." onSave={()=>{dispatch({type:'prediction',key:'cannonConclusion',value:'air'});playSound('record');}}/>
    :<><div className="pump-meter"><span style={{width:`${air/3*100}%`}}/></div>
     <div className="stage-action-pair"><button className="secondary full" disabled={busy||air>=3} data-next-action={air<3&&!busy||undefined} onClick={pump}>펌프 누르기 {air}/3</button><button className="primary full" data-next-action={air===3||undefined} disabled={air<3||busy} onClick={release}>집게 풀기</button></div></>}
  </>}
 </Panel></div></div>;
}

// S10: 고칠 곳 셋(낮은 화분, 가운데 현미경 렌즈, 높은 창문). 고칠 곳을 누르면 노즐이 그쪽을 겨눈다(뷰박스 0 0 640 340).
const AIMS:Aim[]=['low','mid','high'],AIM_DEG:Record<Aim,number>={low:26,mid:6,high:-32};
const PIVOT:[number,number]=[108,103],NOZZLE=62;
const JOBS:Record<CannonJob,{name:string;place:string;before:string;after:string;at:[number,number,number,number]}>={
 plant:{name:'낮은 화분에 물 주기',place:'시든 새싹',before:'plant-dry',after:'plant-fresh',at:[248,222,84,84]},
 lens:{name:'현미경 렌즈 먼지 날리기',place:'먼지 낀 현미경',before:'microscope-dusty',after:'microscope-clean',at:[388,136,92,100]},
 window:{name:'높은 창문 씻기',place:'얼룩진 창문',before:'window-dusty',after:'window-clean',at:[508,14,116,116]},
};
const TARGET:Record<CannonJob,[number,number]>={plant:[290,238],lens:[434,164],window:[566,72]};
function tip(aim:Aim):[number,number]{const r=AIM_DEG[aim]*Math.PI/180;return [PIVOT[0]+NOZZLE*Math.cos(r),PIVOT[1]+NOZZLE*Math.sin(r)];}
function shotEnd(mode:'water'|'air',aim:Aim,pumps:number):[number,number]{
 const [x,y]=tip(aim),r=AIM_DEG[aim]*Math.PI/180;
 return mode==='air'?(aim==='mid'?TARGET.lens:aim==='low'?TARGET.plant:[x+Math.cos(r)*190,y+Math.sin(r)*190]):aim==='low'?TARGET.plant:aim==='mid'?TARGET.lens:pumps===3?TARGET.window:pumps===2?[505,306]:[360,306];
}
function shotPath(mode:'water'|'air',aim:Aim,pumps:number){
 const [x,y]=tip(aim),r=AIM_DEG[aim]*Math.PI/180,dir:[number,number]=[Math.cos(r),Math.sin(r)],end=shotEnd(mode,aim,pumps);
 if(mode==='air')return `M${x} ${y} L${end[0]} ${end[1]}`;
 const k=Math.hypot(end[0]-x,end[1]-y)*.45;return `M${x} ${y} Q${x+dir[0]*k} ${y+dir[1]*k} ${end[0]} ${end[1]}`;
}
export function CannonUse(){
 const {save,dispatch}=useGame(),reduced=save.settings.reducedMotion,jobs=save.checkpoints.cannonJobs;
 const [mode,setMode]=useState<'water'|'air'>('water'),[target,setTarget]=useState<CannonJob|null>(null),[aim,setAim]=useState<Aim>('low'),[air,setAir]=useState(0),[presses,setPresses]=useState(0);
 const [shot,setShot]=useState<{mode:'water'|'air';aim:Aim;pumps:number;job:CannonJob|null;text:string;done:boolean}|null>(null),[drag,setDrag]=useState<number|null>(null);
 // 못 고친 까닭에 맞춰 다음에 누를 것 하나만 빛난다: 병 속이 안 맞았으면 병 속 바꾸기(swap), 공기가 모자랐으면 펌프를 끝까지.
 const [miss,setMiss]=useState<{swap:'water'|'air'|null;text:string;glow:boolean}|null>(null);
 // 2026-12-26 한 곳에서 처음 빗나가면 까닭 글만 보여 주고 아무것도 빛내지 않는다. 같은 곳에서 또 빗나가면 그때 하나를 빛낸다.
 const missedOnce=useRef(new Set<CannonJob>());
 // 문장 조각을 잘못 고르면 높은 창문을 펌프 한 번으로 다시 쏴 보고(short를 끈다) 다시 고른다.
 const [relook,setRelook]=useState(false);
 const later=useLater(reduced),svg=useRef<SVGSVGElement>(null),grab=useRef<{x:number;y:number;moved:boolean}|null>(null),skip=useRef(false);
 // 결론은 높은 창문에 덜 눌러 쏜 물(못 닿음)을 본 다음에 묻는다. 첫 발에 세 번 눌러 맞혔으면 창문을 한 번 더 겨눠 덜 눌러 쏘게 한다.
 const [short,setShort]=useState(false);
 const busy=!!shot&&!shot.done,left=cannonJobs.filter(j=>!jobs.includes(j));
 const compare=!left.length&&!short&&save.predictions.cannonUseConclusion!=='amount',locked=(j:CannonJob)=>jobs.includes(j)&&!(compare&&j==='window');
 const choosing=!target&&(left.length>0||compare)&&!busy;
 const quiet=!!miss&&!miss.glow,swap=busy||!target||quiet?null:miss?.swap??null,need=miss&&!miss.swap?3:1;
 // 고친 뒤 그림을 미리 불러 둬서, 맞히는 순간 바로 바뀌게 한다.
 useEffect(()=>preload([...cannonJobs.map(j=>JOBS[j].after),'clip-open','splash','puff','sparkle']),[]);
 // 고칠 곳을 누르면 노즐이 그쪽을 겨눈다. 이미 고친 곳은 다시 고르지 않는다.
 function pick(j:CannonJob){if(busy||locked(j))return;if(j!==target){setMiss(null);setAir(0);}setTarget(j);setAim(jobAims[j]);if(shot?.done)setShot(null);playSound('select');}
 function pump(){if(busy||!target)return;setAir(n=>Math.min(3,n+1));setPresses(p=>p+1);if(shot?.done)setShot(null);playSound('air');}
 function fire(){
  if(busy||air<1||!target)return;const o=shotOutcome(mode,aim,air);setShot({mode,aim,pumps:air,...o,done:false});playSound(mode==='water'?'pour':'air');
  // 고쳤으면 고칠 곳을 비워서, 남은 곳이 다음 차례로 빛나게 한다. 못 고쳤으면 그곳을 그대로 두고 바꿔서 다시 쏜다.
  later(1100,()=>{dispatch({type:'cannonShot',mode,aim,pumps:air});if(mode==='water'&&aim==='high'&&air<3)setShort(true);setShot(s=>s&&{...s,done:true});setAir(0);if(o.job)setTarget(null);const again=!o.job&&missedOnce.current.has(target);if(!o.job)missedOnce.current.add(target);setMiss(o.job?null:{swap:shotSwap(mode,aim),text:o.text,glow:again});playSound(o.job?'success':'retry');});
 }
 function chooseMode(m:'water'|'air'){if(busy)return;setMode(m);setMiss(null);if(shot?.done)setShot(null);playSound('pour');}
 // 노즐을 끌면 가까운 고칠 곳을 겨눈다. 누르면 남은 곳을 차례로 겨눈다.
 const angleAt=(e:PointerEvent)=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());return Math.max(-60,Math.min(40,Math.atan2(p.y-PIVOT[1],p.x-PIVOT[0])*180/Math.PI));};
 const nearest=(deg:number)=>AIMS.reduce((a,b)=>Math.abs(AIM_DEG[b]-deg)<Math.abs(AIM_DEG[a]-deg)?b:a);
 function down(e:PointerEvent<SVGGElement>){if(busy||e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);grab.current={x:e.clientX,y:e.clientY,moved:false};}
 function move(e:PointerEvent){const g=grab.current;if(!g)return;if(!g.moved&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<8)return;g.moved=true;setDrag(angleAt(e));}
 function up(e:PointerEvent){const g=grab.current;grab.current=null;setDrag(null);if(!g?.moved)return;skip.current=true;window.setTimeout(()=>{skip.current=false;},0);const a=nearest(angleAt(e));pick(cannonJobs.find(j=>jobAims[j]===a)!);}
 const cycle=()=>{if(skip.current){skip.current=false;return;}if(left.length)pick(left[(left.indexOf(target as CannonJob)+1)%left.length]);};
 // 쏜 결과는 아래 안내 한 곳에만 쓴다(패널에 또 쓰지 않는다). 고쳤으면 다음에 누를 곳을 이어서 말한다.
 useActivityGuide(busy?(shot?.mode==='air'?'공기가 어디로 가는지 봐요.':'물이 어디까지 날아가는지 봐요.'):compare?(target!=='window'?(relook?'펌프 누른 횟수와 물이 간 곳을 다시 견줘요. 높은 창문을 겨눠 봐요.':'세 곳을 고쳤어요! 높은 창문을 다시 겨눠 봐요.'):mode!=='water'?'물을 채우고 펌프를 한 번만 눌러 쏴 봐요.':air<1?'이번에는 펌프를 한 번만 눌러 쏴 봐요.':'집게를 풀어 물이 어디까지 가는지 봐요.'):!left.length?(save.predictions.cannonUseConclusion==='amount'?'세 곳을 모두 고쳤어요! 제작소가 환해졌어요.':'세 곳을 모두 고쳤어요! 무엇이 보였는지 골라요.'):shot?.done?shot.text+(shot.job?' 다음에 고칠 곳을 눌러요.':''):!target?'먼저 고칠 곳을 눌러요.':miss?miss.text:air<1?'병 속을 정하고 펌프를 눌러요.':'공기를 더 넣거나, 집게를 풀어 쏴요.',busy||quiet||(!left.length&&!compare)?undefined:compare?(target!=='window'?'고칠 곳':mode!=='water'?'병 속':air<1?'펌프':'쏘기'):!target?'고칠 곳':swap?'병 속':air<need?'펌프':'쏘기');
 useExperimentPlayback({label:'물대포로 세 곳 고치기 재생',enabled:left.length>0&&!busy,run:async flow=>{
  const wait=(ms:number)=>flow.wait(reduced?250:ms);
  for(const [job,m,n] of [['plant','water',1],['lens','air',1],['window','water',3]] as const){
   if(jobs.includes(job))continue;const a=jobAims[job];setMiss(null);setMode(m);setTarget(job);setAim(a);setShot(null);await wait(400);if(flow.isStopped())return;
   for(let i=1;i<=n;i++){setAir(i);setPresses(p=>p+1);playSound('air');await wait(380);if(flow.isStopped())return;}
   const o=shotOutcome(m,a,n);setShot({mode:m,aim:a,pumps:n,...o,done:false});await wait(1100);if(flow.isStopped())return;
   dispatch({type:'cannonShot',mode:m,aim:a,pumps:n});setShot(s=>s&&{...s,done:true});setAir(0);setTarget(null);await wait(600);if(flow.isStopped())return;
  }
 }});
 const deg=drag??AIM_DEG[aim],wetLens=!!shot?.done&&shot.mode==='water'&&shot.aim==='mid',end=shot&&shotEnd(shot.mode,shot.aim,shot.pumps);
 return <div className="activity-grid cannon-stage"><div className="workspace wc-workspace">
  <svg ref={svg} className="wc-rig wc-use" data-busy={busy||undefined} viewBox="0 0 640 340" role="group" aria-label="물대포와 제작소의 고칠 곳 세 군데">
   <image href={`${ART}workshop-wall.webp`} x="0" y="0" width="640" height="340" preserveAspectRatio="xMidYMax slice"/>
   {/* 고칠 곳이 남은 만큼 제작소가 어둑하고, 창문을 씻으면 햇빛이 들어온다. */}
   <rect className="wc-gloom" x="0" y="0" width="640" height="340" fill="#3a3350" style={{opacity:left.length*.1}}/>
   {jobs.includes('window')&&<path className="wc-sunbeam" d="M528 104 L604 112 L470 306 L270 306 Z" fill="#fff2a8"/>}
   <image href={`${ART}table.webp`} x="372" y="230" width="124" height="80" preserveAspectRatio="none"/>
   {cannonJobs.map(j=>{const t=JOBS[j],[x,y,w,h]=t.at,fixed=jobs.includes(j),off=locked(j);return <g key={j} className={`wc-grab wc-target ${fixed?'is-done':''} ${j==='lens'&&wetLens?'is-wet':''} ${choosing&&!off?'is-hint':''} ${target===j?'is-picked':''}`} data-job={j} {...press(()=>pick(j),busy||off)} aria-label={fixed?`${t.place} · 고쳤어요`:`${t.place} 고치러 겨누기`} aria-pressed={target===j}>
    <rect className="wc-hit" x={x-8} y={y-8} width={w+16} height={h+16}/>
    <ellipse className="wc-ring" cx={x+w/2} cy={y+h/2} rx={w/2+9} ry={h/2+9}/>
    <image href={`${ART}${fixed?t.after:t.before}.webp`} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMax meet"/>
    {j==='lens'&&wetLens&&<g fill="#3f9dcc"><path d="M424 168q-5 8 0 11 5-3 0-11z"/><path d="M440 176q-5 8 0 11 5-3 0-11z"/><path d="M432 188q-5 8 0 11 5-3 0-11z"/></g>}
    {fixed&&<g transform={`translate(${x+w-8} ${y+10})`}><g className="wc-check"><circle r="11" fill="#2e9d57" stroke="#fff" strokeWidth="3"/><path d="M-5 0 L-1.5 4 L5.5 -4" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"/></g></g>}
   </g>;})}
   <image href={`${ART}stand.webp`} x="50" y="285" width="112" height="38" preserveAspectRatio="none"/>
   <Hose d="M51 268 C64 272 70 262 70 236 C70 190 66 132 84 124 C96 120 100 136 101 152"/>
   <g className={`wc-grab wc-pump ${!!target&&air<need&&!busy&&!swap&&!quiet&&(left.length>0||compare)?'is-hint':''}`} {...press(pump,busy||air>=3||!target)} aria-label={`펌프 누르기 · 공기 ${air}/3`}>
    <rect className="wc-hit" x="2" y="140" width="62" height="156"/>
    <g key={presses} className={presses?'wc-pumped':''}><image href="/assets/generated/air-pump.webp" x="8" y="146" width="52" height="146"/></g>
   </g>
   <g transform="translate(76 290) scale(.75)"><Bottle id="wc-use-bottle" tube drop={mode==='air'?100:busy&&shot?.mode==='water'?40:0} air={air*4} airBottom={mode==='air'?-6:FULL}/></g>
   <image href={`${ART}riser.webp`} x="102" y="96" width="12" height="58" preserveAspectRatio="none"/>
   <image href={`${ART}stopper-rubber.webp`} x="92" y="146" width="28" height="24"/>
   <g className={`wc-grab wc-nozzle ${drag!==null?'is-dragging':''}`} style={{transform:`rotate(${deg}deg)`,transformOrigin:`${PIVOT[0]}px ${PIVOT[1]}px`}} {...press(cycle,busy||!left.length)} aria-label={target?`노즐이 겨눈 곳: ${JOBS[target].place}`:'노즐'} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={()=>{grab.current=null;setDrag(null);}}>
    <rect className="wc-hit" x="100" y="80" width="84" height="46"/>
    <image href={`${ART}nozzle.webp`} x="108" y="94.3" width="62" height="17.4"/>
    <image href={`${ART}${busy?'clip-open':'clip'}.webp`} x="122" y="99" width="15" height="18" preserveAspectRatio="none"/>
   </g>
   {shot&&end&&<g key={presses+shot.aim+shot.mode} className={`wc-shot ${shot.mode==='air'?'is-air':'is-water'}`}>
    {shot.mode==='air'?<>{[-5,0,5].map(o=><path key={o} className="wc-jet wc-puff" d={shotPath('air',shot.aim,shot.pumps)} transform={`translate(0 ${o})`} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeDasharray="10 8" pathLength={1}/>)}<image className="wc-splash" href={`${ART}puff.webp`} x={end[0]-30} y={end[1]-22} width="64" height="36"/></>
     :<><path className="wc-jet" d={shotPath('water',shot.aim,shot.pumps)} fill="none" stroke="#3f9dcc" strokeWidth="8" strokeLinecap="round" pathLength={1}/><image className="wc-splash" href={`${ART}splash.webp`} x={end[0]-24} y={end[1]-24} width="50" height="45"/></>}
    {shot.done&&shot.job&&<image className="wc-sparkle" href={`${ART}sparkle.webp`} x={end[0]-4} y={end[1]-52} width="38" height="40"/>}
   </g>}
  </svg>
 </div><div className="tools"><Panel title={`제작소 고치기 · ${jobs.length}/3`}>
  {/* 고칠 곳 목록이 곧 겨누기 단추다. 고칠 곳을 고르기 전에는 이 목록만 빛난다. */}
  <div className="wc-jobs" role="group" aria-label="고칠 곳" data-next-action={choosing||undefined}>{cannonJobs.map(j=>{const fixed=jobs.includes(j),off=locked(j);return <button key={j} type="button" className={`wc-job ${fixed?'done':''} ${choosing&&!off?'is-hint':''}`} aria-pressed={target===j} disabled={off||busy} onClick={()=>pick(j)}><img src={`${ART}${fixed?JOBS[j].after:JOBS[j].before}.webp`} alt=""/><span>{JOBS[j].name}</span><b aria-hidden="true">{fixed?'✓':target===j?'◎':''}</b></button>;})}</div>
  {!left.length&&!compare?<Pieces pieces={USE_PIECES} where="높은 창문에 쏠 때 " saved={save.predictions.cannonUseConclusion==='amount'} look="펌프를 누른 횟수와 물이 간 곳을 다시 견줘 봐요." onSave={()=>{dispatch({type:'prediction',key:'cannonUseConclusion',value:'amount'});playSound('record');}} onMiss={()=>{setShort(false);setRelook(true);setMiss(null);setShot(null);}}/>
   :target&&<>
    <div className="wc-controls" role="group" aria-label="병 속" data-swap={swap??undefined}>
     <Choice selected={mode==='water'} disabled={busy} onClick={()=>chooseMode('water')}>💧 물 채우기</Choice><Choice selected={mode==='air'} disabled={busy} onClick={()=>chooseMode('air')}>💨 물 빼기</Choice>
    </div>
    <div className="pump-meter"><span style={{width:`${air/3*100}%`}}/></div>
    <div className="stage-action-pair"><button className="secondary full" disabled={busy||air>=3} data-next-action={air<need&&!busy&&!swap&&!quiet||undefined} onClick={pump}>펌프 누르기 {air}/3</button><button className="primary full" data-next-action={air>=need&&!busy&&!swap&&!quiet||undefined} disabled={busy||air<1} onClick={fire}>집게 풀어 쏘기</button></div>
   </>}
 </Panel></div></div>;
}
