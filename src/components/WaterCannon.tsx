// 발명 제작소(S09·S10) 공기 물대포(2026-12-11). S09: 통 → 마개 → 발사를 써 보고, 보고, 고친다. S10: 물대포로 공방의 세 가지 일을 한다.
// 틀린 후보를 써 보는 것은 화면 상태로만 두고, 도메인에는 맞는 단계(cannon)와 해낸 일(cannonShot)만 보낸다.
// 장치는 물 높이와 공기 점이 움직여야 해서 SVG로 그리고, 후보·목표물은 그림(public/assets/generated/cannon)을 쓴다.
import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent} from 'react';
import {useGame} from '../state/GameContext';
import {cannonJobs,shotOutcome,type Aim,type CannonJob} from '../domain/model';
import {DragBoard} from './DragBoard';
import {Panel,Choice,useActivityGuide} from '../screens/activity-kit';
import {useExperimentPlayback} from './ExperimentPlayback';
import {playSound} from '../services/audio';
import './water-cannon.css';

const ART='/assets/generated/cannon/';
type Candidate={id:string;label:string;ok:boolean;seen:string};
const CONTAINERS:Candidate[]=[
 {id:'paper-box',label:'종이 상자',ok:false,seen:'종이에 물이 스며들어 흐물흐물해졌어.'},
 {id:'net-bag',label:'그물 주머니',ok:false,seen:'구멍으로 물이 줄줄 빠져나갔어.'},
 {id:'bottle',label:'플라스틱 병',ok:true,seen:'물이 스며들지 않고 병에 그대로 담겼어.'},
];
const STOPPERS:Candidate[]=[
 {id:'stopper-wood',label:'나무 마개',ok:false,seen:'단단해서 틈이 남았어. 공기가 틈으로 새어 나갔어.'},
 {id:'stopper-tissue',label:'휴지 뭉치',ok:false,seen:'휴지가 젖어 흐물흐물해지고 공기가 샜어.'},
 {id:'stopper-rubber',label:'고무 마개',ok:true,seen:'눌리면서 입구에 꼭 맞게 막았어. 공기가 병 안에 모였어.'},
];
const FIRE_RECORD='넣은 공기가 병 위쪽 자리를 차지하고, 물을 관 밖으로 밀어냈어.';
const STEP_NAMES=['통 고르기','마개 고르기','발사'];
// 병(가로 80, 몸통 아래 끝 y=0 기준)을 그리는 경로. 두 화면이 같은 병을 다른 자리·크기로 쓴다.
const BOTTLE='M26 -166 V-150 Q26 -140 14 -134 Q0 -126 0 -110 V-12 Q0 0 12 0 H68 Q80 0 80 -12 V-110 Q80 -126 66 -134 Q54 -140 54 -150 V-166 Z';
// 공기 점: 넣은 횟수만큼 병 위쪽(물 위)에 모인다. spread = 물이 나간 뒤 넓어진 공기 자리까지 퍼진다.
function airDots(count:number,top:number,bottom:number){
 const rows=Math.ceil(count/4),gap=Math.max(6,(bottom-top-10)/Math.max(rows,1));
 return Array.from({length:count},(_,i)=>{const col=i%4,row=Math.floor(i/4);return <circle key={i} className="wc-air-dot" cx={17+col*15+(row%2)*7} cy={top+5+(row+.5)*gap} r={3.4+(i%3)*.8}/>;});
}
const FULL=-96; // 병 속 물 높이(병 바닥 0 기준). 위쪽 빈자리에 공기가 모인다.
function Bottle({drop=0,air=0,airBottom=FULL,id}:{drop?:number;air?:number;airBottom?:number;id:string}){
 return <g className="wc-bottle">
  <defs><clipPath id={id}><path d={BOTTLE}/></clipPath></defs>
  <path d={BOTTLE} fill="#eef9ff" opacity=".9"/>
  <g clipPath={`url(#${id})`}><rect className="wc-water" x="-4" y={FULL} width="88" height={-FULL+4} style={{transform:`translateY(${drop}px)`}}/>{airDots(air,-126,airBottom)}</g>
  <path d={BOTTLE} fill="none" stroke="#2f5566" strokeWidth="4" strokeLinejoin="round"/>
  <path d="M10 -104 V-22" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".75"/>
 </g>;
}
const press=(run:()=>void,disabled=false)=>({role:'button',tabIndex:disabled?-1:0,'aria-disabled':disabled||undefined,onClick:()=>{if(!disabled)run();},onKeyDown:(e:KeyboardEvent)=>{if((e.key==='Enter'||e.key===' ')&&!disabled){e.preventDefault();run();}}});
function useLater(reduced:boolean){
 const timer=useRef<number|undefined>(undefined);useEffect(()=>()=>window.clearTimeout(timer.current),[]);
 return (ms:number,f:()=>void)=>{window.clearTimeout(timer.current);timer.current=window.setTimeout(f,reduced?Math.min(ms,300):ms);};
}

export function CannonBuild(){
 const {save,dispatch}=useGame(),reduced=save.settings.reducedMotion,saved=save.checkpoints.cannonStep;
 const [view,setView]=useState(Math.min(saved,2)),[placed,setPlaced]=useState<string|null>(null),[run,setRun]=useState<'idle'|'busy'|'seen'>('idle');
 const [tried,setTried]=useState<string[]>([]),[air,setAir]=useState(saved===3?3:0),[fired,setFired]=useState(saved===3),[presses,setPresses]=useState(0);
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
  :run==='busy'?'공기가 모인 곳과 물이 나가는 곳을 봐요.':fired?'물대포 완성! 넣은 공기가 물을 밀어냈어요.':air<3?`펌프를 눌러 공기를 넣어요 (${air}/3).`:'집게를 풀어 물을 쏴 봐요!',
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
  <ellipse cx="240" cy="284" rx="200" ry="12" fill="#557d5a" opacity=".14"/>
  <rect x="176" y="262" width="128" height="18" rx="5" fill="#b98a52" stroke="#7a5a33" strokeWidth="2.5"/>
  {view>=1&&<><path className="wc-hose" d="M86 104 C120 34 206 34 232 96" fill="none" stroke="#3f6f6a" strokeWidth="7" strokeLinecap="round"/>
   <g className={`wc-grab wc-pump ${view===2&&!fired&&air<3||view===1&&!!cand&&run==='idle'?'is-hint':''}`} {...press(pump,busy||view===1&&!cand)} aria-label={view===2?`펌프 누르기 · 공기 ${air}/3`:'펌프 한 번 누르기'}>
    <rect className="wc-hit" x="34" y="86" width="78" height="180"/>
    <g key={presses} className={presses?'wc-pumped':''}><image href="/assets/generated/air-pump.webp" x="40" y="92" width="64" height="166"/></g>
   </g></>}
  {/* 0단계: 고른 통. 병이면 SVG 병을 그려 물이 차는 모습을 보인다. */}
  {vessel&&vessel!=='bottle'&&<image className={`wc-vessel ${run!=='idle'?'is-'+vessel:''}`} href={`${ART}${vessel}.webp`} x="184" y="118" width="112" height="146" preserveAspectRatio="xMidYMax meet"/>}
  {vessel==='bottle'&&<g transform="translate(200 262)"><Bottle id="wc-build-bottle" drop={drop} air={dots} airBottom={view===2&&fired?FULL+56:FULL}/>
   {(view>=1&&stopper)&&<path d="M46 -150 V-18" stroke="#5f8a86" strokeWidth="4" opacity=".8"/>}</g>}
  {view===0&&run!=='idle'&&vessel&&<path className="wc-pour" d="M372 82 Q330 86 242 122" fill="none" stroke="#3f9dcc" strokeWidth="8" strokeLinecap="round"/>}
  {view===0&&run!=='idle'&&vessel==='net-bag'&&<><path className="wc-drain" d="M228 170 V262 M252 180 V262" fill="none" stroke="#3f9dcc" strokeWidth="5" strokeLinecap="round" strokeDasharray="10 9"/><ellipse className="wc-puddle" cx="240" cy="282" rx="70" ry="8" fill="#3f9dcc" opacity=".55"/></>}
  {view===0&&run!=='idle'&&vessel==='paper-box'&&<g className="wc-drip" fill="#3f9dcc"><path d="M206 266q-5 8 0 11 5-3 0-11z"/><path d="M262 268q-5 8 0 11 5-3 0-11z"/><ellipse cx="240" cy="283" rx="44" ry="6" opacity=".5"/></g>}
  {view===0&&<g className={`wc-grab wc-jug ${busy?'is-pouring':''} ${placed&&run==='idle'?'is-hint':''}`} {...press(tryIt,!placed||run!=='idle')} aria-label="물통 기울여 물 붓기">
   <rect className="wc-hit" x="360" y="40" width="96" height="110"/>
   <path d="M378 62 H436 Q446 62 446 72 V132 Q446 142 436 142 H388 Q378 142 378 132 Z" fill="#cfeefa" stroke="#2f5566" strokeWidth="4" strokeLinejoin="round"/>
   <path d="M380 92 H444 V132 Q444 140 436 140 H388 Q380 140 380 132 Z" fill="#3f9dcc" opacity=".85"/>
   <path d="M378 70 L360 78 L378 86" fill="#cfeefa" stroke="#2f5566" strokeWidth="4" strokeLinejoin="round"/>
   <path d="M446 78 Q468 82 466 104 Q464 120 446 122" fill="none" stroke="#2f5566" strokeWidth="5"/>
  </g>}
  {stopper&&<><image className={`wc-stopper ${leak&&stopper==='stopper-tissue'?'is-soggy':''}`} href={`${ART}${stopper}.webp`} x="224" y="78" width="32" height="30" preserveAspectRatio="xMidYMid meet"/>
   <path className="wc-tube" d="M248 82 V58 Q248 48 258 48 H344" fill="none" stroke="#5f8a86" strokeWidth="6" strokeLinecap="round"/>
   <path d="M342 40 L366 44 V52 L342 56 Z" fill="#d7b25c" stroke="#7a6230" strokeWidth="2.5" strokeLinejoin="round"/></>}
  {leak&&<g className="wc-hiss" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeDasharray="7 6"><path d="M222 92 L192 80"/><path d="M222 100 L190 104"/><path d="M258 92 L288 80"/><path d="M258 100 L290 104"/><text x="296" y="94" fill="#c4572b" stroke="none" fontSize="18" fontWeight="800" strokeDasharray="0">쉬익</text></g>}
  {sealed&&<path className="wc-jet wc-dribble" d="M366 48 Q380 52 384 72" fill="none" stroke="#3f9dcc" strokeWidth="5" strokeLinecap="round"/>}
  {view===2&&<g className={`wc-grab wc-clip ${air===3&&!fired&&!busy?'is-hint':''}`} {...press(release,air<3||fired||busy)} aria-label={fired?'집게 풀림':'집게 풀어 쏘기'}>
   <rect className="wc-hit" x="274" y="18" width="62" height="62"/>
   <g className={firing||fired?'wc-clip-open':''}><rect x="296" y="38" width="16" height="20" rx="3" fill="#e2852b" stroke="#8a4a14" strokeWidth="2.5"/></g>
  </g>}
  {(firing||view===2&&fired)&&<><path className="wc-jet" d="M366 48 Q432 4 470 150" fill="none" stroke="#3f9dcc" strokeWidth="8" strokeLinecap="round" pathLength={1}/><g className="wc-splash" fill="#3f9dcc"><path d="M462 158q-5 8 0 11 5-3 0-11z"/><path d="M474 164q-5 8 0 11 5-3 0-11z"/></g></>}
  {view===0&&<g className={`wc-drop ${picked?'is-awaiting':''} ${placed?'':'is-empty'}`} data-drop-slot="stand" {...press(()=>put('stand'),!picked)} aria-label={picked?'받침대에 놓기':'받침대'}><rect x="180" y="112" width="120" height="152" rx="10"/></g>}
  {view===1&&<g className={`wc-drop ${picked?'is-awaiting':''} ${placed?'':'is-empty'}`} data-drop-slot="mouth" {...press(()=>put('mouth'),!picked)} aria-label={picked?'병 입구에 놓기':'병 입구'}><rect x="204" y="58" width="72" height="60" rx="12"/></g>}
 </svg>;
 // 아직 안 써 본 후보만 다음 차례로 빛낸다(틀린 후보를 다시 권하지 않게).
 const fresh=list.find(c=>!tried.includes(c.id)&&c.id!==placed)?.id;
 const tokens=list.map(c=>({id:c.id,label:c.label+(tried.includes(c.id)?' ✗':''),image:`${ART}${c.id}.webp`,placed:placed===c.id,check:false,next:c.id===fresh}));
 return <div className="activity-grid cannon-stage"><div className="workspace wc-workspace">
  {view<2?<DragBoard key={view} variant="cards" guide={!okSeen&&run!=='busy'&&(!placed||run==='seen')} label={view===0?'통 후보를 받침대로 끌어 놓아요 (눌러서 옮겨도 돼요)':'마개 후보를 병 입구로 끌어 놓아요 (눌러서 옮겨도 돼요)'} tokens={tokens} slots={[{id:view===0?'stand':'mouth',label:view===0?'받침대':'병 입구'}]} onPlace={id=>place(id)} renderTargets={({picked,place:put})=>rig(picked,put)}/>:rig(null,()=>{})}
 </div><div className="tools"><Panel title={STEP_NAMES[view]+(view<2?' · 써 보고 골라요':' · 펌프로 쏴 봐요')}>
  <ol className="wc-steps">{STEP_NAMES.map((name,i)=><li key={name} className={saved>i?'done':i===view?'current':''}>{i+1}. {name} {saved>i?'✓':''}</li>)}</ol>
  {view<2?<>
   {/* 단추가 기록 위에 있어야 기록이 쌓여도 자리가 그대로다. 기록은 최근 것이 위. */}
   {okSeen?<button className="primary full" data-next-action="true" onClick={next}>{view===0?'마개 고르기':'발사 준비'} →</button>
    :<button className="secondary full" disabled={!placed||run!=='idle'} onClick={view===0?tryIt:pump}>{view===0?'물 붓기':'펌프 한 번 누르기'}</button>}
   <ul className="wc-records">{[...tried,...(okSeen&&placed?[placed]:[])].reverse().map(id=>list.find(c=>c.id===id)!).map(c=><li key={c.id} className={c.ok?'ok':'no'}><img src={`${ART}${c.id}.webp`} alt=""/><span><b>{c.label} {c.ok?'✓':'✗'}</b>{c.seen}</span></li>)}</ul>
  </>:<>
   {fired?<div className="evidence-card"><small>관찰 기록 ✓</small><p>{FIRE_RECORD}</p></div>
    :<><div className="pump-meter"><span style={{width:`${air/3*100}%`}}/></div>
     <div className="stage-action-pair"><button className="secondary full" disabled={busy||air>=3} onClick={pump}>펌프 누르기 {air}/3</button><button className="primary full" data-next-action={air===3||undefined} disabled={air<3||busy} onClick={release}>집게 풀기</button></div></>}
  </>}
 </Panel></div></div>;
}

// S10: 목표 셋(낮은 화분, 가운데 현미경 렌즈, 높은 창문). 노즐 각도와 끝점(뷰박스 0 0 640 340).
const AIMS:Aim[]=['low','mid','high'],AIM_DEG:Record<Aim,number>={low:14,mid:-14,high:-42},AIM_NAMES:Record<Aim,string>={low:'낮게',mid:'가운데',high:'높게'};
const PIVOT:[number,number]=[150,110],NOZZLE=46;
const JOBS:Record<CannonJob,{name:string;before:string;after:string;at:[number,number,number,number]}>={
 plant:{name:'낮은 화분에 물 주기',before:'plant-dry',after:'plant-fresh',at:[248,226,84,84]},
 lens:{name:'현미경 렌즈 먼지 날리기',before:'microscope-dusty',after:'microscope-clean',at:[388,138,92,100]},
 window:{name:'높은 창문 씻기',before:'window-dusty',after:'window-clean',at:[508,16,116,116]},
};
const TARGET:Record<CannonJob,[number,number]>={plant:[290,240],lens:[434,166],window:[566,74]};
function tip(aim:Aim):[number,number]{const r=AIM_DEG[aim]*Math.PI/180;return [PIVOT[0]+NOZZLE*Math.cos(r),PIVOT[1]+NOZZLE*Math.sin(r)];}
function shotPath(mode:'water'|'air',aim:Aim,pumps:number){
 const [x,y]=tip(aim),r=AIM_DEG[aim]*Math.PI/180,dir:[number,number]=[Math.cos(r),Math.sin(r)];
 const end:[number,number]=mode==='air'?(aim==='mid'?TARGET.lens:aim==='low'?TARGET.plant:[x+dir[0]*190,y+dir[1]*190]):aim==='low'?TARGET.plant:aim==='mid'?TARGET.lens:pumps===3?TARGET.window:pumps===2?[505,306]:[360,306];
 if(mode==='air')return `M${x} ${y} L${end[0]} ${end[1]}`;
 const k=Math.hypot(end[0]-x,end[1]-y)*.45;return `M${x} ${y} Q${x+dir[0]*k} ${y+dir[1]*k} ${end[0]} ${end[1]}`;
}
export function CannonUse(){
 const {save,dispatch}=useGame(),reduced=save.settings.reducedMotion,jobs=save.checkpoints.cannonJobs;
 const [mode,setMode]=useState<'water'|'air'>('water'),[aim,setAim]=useState<Aim>('low'),[air,setAir]=useState(0),[presses,setPresses]=useState(0);
 const [shot,setShot]=useState<{mode:'water'|'air';aim:Aim;pumps:number;job:CannonJob|null;text:string;done:boolean}|null>(null),[drag,setDrag]=useState<number|null>(null);
 const later=useLater(reduced),svg=useRef<SVGSVGElement>(null),grab=useRef<{x:number;y:number;moved:boolean}|null>(null),skip=useRef(false);
 const busy=!!shot&&!shot.done,left=cannonJobs.filter(j=>!jobs.includes(j));
 // 고친 뒤 그림을 미리 불러 둬서, 맞히는 순간 바로 바뀌게 한다.
 useEffect(()=>{for(const j of cannonJobs)new Image().src=`${ART}${JOBS[j].after}.webp`;},[]);
 function pump(){if(busy)return;setAir(n=>Math.min(3,n+1));setPresses(p=>p+1);if(shot?.done)setShot(null);playSound('air');}
 function fire(){
  if(busy||air<1)return;const o=shotOutcome(mode,aim,air);setShot({mode,aim,pumps:air,...o,done:false});playSound(mode==='water'?'pour':'air');
  later(1100,()=>{dispatch({type:'cannonShot',mode,aim,pumps:air});setShot(s=>s&&{...s,done:true});setAir(0);playSound(o.job?'success':'retry');});
 }
 function chooseAim(a:Aim){if(busy)return;setAim(a);if(shot?.done)setShot(null);}
 function chooseMode(m:'water'|'air'){if(busy)return;setMode(m);if(shot?.done)setShot(null);playSound('pour');}
 // 노즐을 끌면 세 각도 중 가까운 곳에 멈춘다. 누르면 낮게 → 가운데 → 높게 차례로 바뀐다.
 const angleAt=(e:PointerEvent)=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());return Math.max(-60,Math.min(30,Math.atan2(p.y-PIVOT[1],p.x-PIVOT[0])*180/Math.PI));};
 const nearest=(deg:number)=>AIMS.reduce((a,b)=>Math.abs(AIM_DEG[b]-deg)<Math.abs(AIM_DEG[a]-deg)?b:a);
 function down(e:PointerEvent<SVGGElement>){if(busy||e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);grab.current={x:e.clientX,y:e.clientY,moved:false};}
 function move(e:PointerEvent){const g=grab.current;if(!g)return;if(!g.moved&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<8)return;g.moved=true;setDrag(angleAt(e));}
 function up(e:PointerEvent){const g=grab.current;grab.current=null;setDrag(null);if(!g?.moved)return;skip.current=true;window.setTimeout(()=>{skip.current=false;},0);chooseAim(nearest(angleAt(e)));}
 const cycle=()=>{if(skip.current){skip.current=false;return;}chooseAim(AIMS[(AIMS.indexOf(aim)+1)%3]);};
 useActivityGuide(busy?'물이 어디까지 날아가는지 봐요.':shot?.done?shot.text:!left.length?'세 가지 일을 모두 해냈어요!':air<1?'노즐을 끌어 겨누고, 펌프를 눌러 공기를 넣어요.':'「집게 풀어 쏘기」를 눌러요.',busy?undefined:shot?.done?undefined:air<1?'펌프':'쏘기');
 useExperimentPlayback({label:'물대포 세 가지 일 재생',enabled:left.length>0&&!busy,run:async flow=>{
  const wait=(ms:number)=>flow.wait(reduced?250:ms);
  for(const [job,m,a,n] of [['plant','water','low',1],['lens','air','mid',1],['window','water','high',3]] as const){
   if(jobs.includes(job))continue;setMode(m);setAim(a);setShot(null);
   for(let i=1;i<=n;i++){setAir(i);setPresses(p=>p+1);playSound('air');await wait(380);if(flow.isStopped())return;}
   const o=shotOutcome(m,a,n);setShot({mode:m,aim:a,pumps:n,...o,done:false});await wait(1100);if(flow.isStopped())return;
   dispatch({type:'cannonShot',mode:m,aim:a,pumps:n});setShot(s=>s&&{...s,done:true});setAir(0);await wait(600);if(flow.isStopped())return;
  }
 }});
 const deg=drag??AIM_DEG[aim],wetLens=!!shot?.done&&shot.mode==='water'&&shot.aim==='mid';
 return <div className="activity-grid cannon-stage"><div className="workspace wc-workspace">
  <svg ref={svg} className="wc-rig wc-use" data-busy={busy||undefined} viewBox="0 0 640 340" role="group" aria-label="물대포와 공방의 세 목표">
   <rect x="0" y="0" width="640" height="308" rx="14" fill="#f6ecd9"/><rect x="0" y="300" width="640" height="40" rx="8" fill="#d8bd92"/>
   {cannonJobs.map(j=>{const t=JOBS[j],[x,y,w,h]=t.at;return <g key={j} className={`wc-target ${jobs.includes(j)?'is-done':''} ${j==='lens'&&wetLens?'is-wet':''}`}>
    {j==='lens'&&<><rect x="378" y="236" width="112" height="10" rx="3" fill="#a97c48" stroke="#7a5a33" strokeWidth="2"/><path d="M390 246 V300 M478 246 V300" stroke="#7a5a33" strokeWidth="6"/></>}
    <image href={`${ART}${jobs.includes(j)?t.after:t.before}.webp`} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMax meet"/>
    {j==='lens'&&wetLens&&<g fill="#3f9dcc"><path d="M424 170q-5 8 0 11 5-3 0-11z"/><path d="M440 178q-5 8 0 11 5-3 0-11z"/><path d="M432 190q-5 8 0 11 5-3 0-11z"/></g>}
   </g>;})}
   <rect x="54" y="290" width="116" height="14" rx="5" fill="#b98a52" stroke="#7a5a33" strokeWidth="2.5"/>
   <path className="wc-hose" d="M40 158 C50 112 90 112 100 152" fill="none" stroke="#3f6f6a" strokeWidth="6" strokeLinecap="round"/>
   <g className={`wc-grab wc-pump ${air<1&&!busy?'is-hint':''}`} {...press(pump,busy||air>=3)} aria-label={`펌프 누르기 · 공기 ${air}/3`}>
    <rect className="wc-hit" x="2" y="140" width="62" height="156"/>
    <g key={presses} className={presses?'wc-pumped':''}><image href="/assets/generated/air-pump.webp" x="8" y="146" width="52" height="146"/></g>
   </g>
   <g transform="translate(76 290) scale(.75)"><Bottle id="wc-use-bottle" drop={mode==='air'?100:busy&&shot?.mode==='water'?40:0} air={air*4} airBottom={mode==='air'?-6:FULL}/></g>
   <image href={`${ART}stopper-rubber.webp`} x="92" y="148" width="28" height="22"/>
   <path className="wc-tube" d="M110 152 V120 Q110 110 120 110 H150" fill="none" stroke="#5f8a86" strokeWidth="5" strokeLinecap="round"/>
   <g className={`wc-grab wc-nozzle ${drag!==null?'is-dragging':''}`} style={{transform:`rotate(${deg}deg)`,transformOrigin:`${PIVOT[0]}px ${PIVOT[1]}px`}} {...press(cycle,busy)} aria-label={`노즐 겨누기: ${AIM_NAMES[aim]}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={()=>{grab.current=null;setDrag(null);}}>
    <rect className="wc-hit" x="130" y="88" width="84" height="44"/>
    <path d="M150 110 H184" stroke="#5f8a86" strokeWidth="6" strokeLinecap="round"/>
    <path d="M182 101 L198 106 V114 L182 119 Z" fill="#d7b25c" stroke="#7a6230" strokeWidth="2.5" strokeLinejoin="round"/>
    <circle cx="150" cy="110" r="9" fill="#6f8f93" stroke="#3f6164" strokeWidth="2.5"/>
   </g>
   <rect x="126" y="104" width="12" height="13" rx="3" fill={busy?'#f3b46a':'#e2852b'} stroke="#8a4a14" strokeWidth="2"/>
   {shot&&<g key={presses+shot.aim+shot.mode} className={`wc-shot ${shot.mode==='air'?'is-air':'is-water'}`}>
    {shot.mode==='air'?[-5,0,5].map(o=><path key={o} className="wc-jet wc-puff" d={shotPath('air',shot.aim,shot.pumps)} transform={`translate(0 ${o})`} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeDasharray="10 8" pathLength={1}/>)
     :<path className="wc-jet" d={shotPath('water',shot.aim,shot.pumps)} fill="none" stroke="#3f9dcc" strokeWidth="8" strokeLinecap="round" pathLength={1}/>}
   </g>}
  </svg>
 </div><div className="tools"><Panel title={`물대포로 공방 고치기 · ${jobs.length}/3`}>
  <ul className="wc-jobs">{cannonJobs.map(j=><li key={j} className={jobs.includes(j)?'done':''}><img src={`${ART}${jobs.includes(j)?JOBS[j].after:JOBS[j].before}.webp`} alt=""/><span>{JOBS[j].name}</span><b>{jobs.includes(j)?'✓':''}</b></li>)}</ul>
  <div className="wc-controls" role="group" aria-label="병 속">
   <Choice selected={mode==='water'} disabled={busy} onClick={()=>chooseMode('water')}>💧 물 채우기</Choice><Choice selected={mode==='air'} disabled={busy} onClick={()=>chooseMode('air')}>💨 물 빼기</Choice>
  </div>
  <div className="wc-controls" role="group" aria-label="겨누기">{AIMS.map(a=><Choice key={a} selected={aim===a} disabled={busy} onClick={()=>chooseAim(a)}>{AIM_NAMES[a]}</Choice>)}</div>
  <div className="pump-meter"><span style={{width:`${air/3*100}%`}}/></div>
  <div className="stage-action-pair"><button className="secondary full" disabled={busy||air>=3} onClick={pump}>펌프 누르기 {air}/3</button><button className="primary full" data-next-action={air>0&&!busy||undefined} disabled={busy||air<1} onClick={fire}>집게 풀어 쏘기</button></div>
  {shot?.done&&<p className={`sample-feedback ${shot.job?'success':'retry'}`} role="status">{shot.text}</p>}
 </Panel></div></div>;
}
