import {lazy,Suspense,useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {makerOrders,evaluateOrder,untested,seenOnly,type MakerOrder} from '../domain/maker';
import {canCompleteInvestigation,type Screen} from '../domain/model';
import {useGame} from '../state/GameContext';
import {playSound} from '../services/audio';
import {Modal} from './Modal';
import {Choice,ObjectMatter} from '../screens/activity-kit';
import './maker-mission.css';
const Pinwheel3D=lazy(()=>import('../game/Pinwheel3D'));

type Guide=(text:string,focus?:string)=>void;
export function MakerMission({screen,onGuide}:{screen:string;onGuide?:Guide}){
 const order=makerOrders.find(o=>o.screen===screen);
 return order?<Bench key={screen} order={order} onGuide={onGuide}/>:null;
}

function Bench({order,onGuide}:{order:MakerOrder;onGuide?:Guide}){
 const {save,dispatch}=useGame(),old=save.deliveries?.[order.screen];
 // Parts placed before a reload come back from the record (B14); a delivered order shows what was delivered.
 const [parts,setParts]=useState<Record<string,string>>(old?.parts??save.makerDrafts?.[order.screen]??{});
 const [selected,setSelected]=useState<{slot:string;id:string}|null>(null);
 const [lookingAt,setLookingAt]=useState<string|null>(null);
 const [phase,setPhase]=useState<'build'|'running'|'result'>(old?'result':'build');
 const [attempts,setAttempts]=useState(old?.attempts??0),[delivered,setDelivered]=useState(!!old);
 const [detail,setDetail]=useState<'conditions'|'result'|null>(null);
 // 2026-12-22 두 재료를 같은 조건으로 시험한 뒤 관찰 근거로 고른다: tested는 시험해 본 `자리:재료`, ran은 시험해 본 조합(다시 끼우면 그 결과를 바로 보여 준다).
 const reasonSlot=order.slots.find(s=>s.why),key=(p:Record<string,string>)=>order.slots.map(s=>p[s.id]??'').join('|');
 const [tested,setTested]=useState<string[]>(()=>old?order.slots.flatMap(s=>s.choices.map(c=>`${s.id}:${c.id}`)):[]),ran=useRef<string[]>([]);
 const [asking,setAsking]=useState(false),[wrongReason,setWrongReason]=useState(''),askedAt=useRef(0);
 const todo=delivered?[]:untested(order,tested),compared=todo.length===0;
 // 재료 카드를 손가락으로 끌어 그림 위 아무 데나 놓으면 그 재료의 자리에 끼워진다(터치·마우스 공통 pointer 끌기).
 const [drag,setDrag]=useState<{slot:string;id:string;x:number;y:number}|null>(null),[pop,setPop]=useState<string|null>(null);
 const grabbed=useRef<{slot:string;id:string;x:number;y:number;moved:boolean}|null>(null),suppressClick=useRef(false),popTimer=useRef(0);
 useEffect(()=>()=>clearTimeout(popTimer.current),[]);
 function grabChoice(e:React.PointerEvent<HTMLButtonElement>,slot:string,id:string){if(running||e.button!==0)return;suppressClick.current=false;/* 손가락 끌기 뒤에는 click이 오지 않아 깃발이 남는다 */e.currentTarget.setPointerCapture(e.pointerId);grabbed.current={slot,id,x:e.clientX,y:e.clientY,moved:false};}
 function moveChoice(e:React.PointerEvent){const g=grabbed.current;if(!g)return;if(!g.moved&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<8)return;g.moved=true;setDrag({slot:g.slot,id:g.id,x:e.clientX,y:e.clientY});}
 function dropChoice(e:React.PointerEvent){const g=grabbed.current;grabbed.current=null;if(!g?.moved)return;setDrag(null);suppressClick.current=true;
  if(document.elementFromPoint(e.clientX,e.clientY)?.closest('.maker-scene'))place(g.slot,g.id);}
 // 고른 재료는 끌어 놓을 때처럼 그림의 어느 자리를 눌러도 제 자리에 끼워진다.
 function activate(slot:string){if(running)return;if(selected)place(selected.slot,selected.id);else setLookingAt(slot);}
 const results=evaluateOrder(order,parts),failed=results.filter(r=>!r.pass),pass=failed.length===0;
 const missing=order.slots.filter(s=>!parts[s.id]).length,ready=missing===0,running=phase==='running';
 const canDeliver=canCompleteInvestigation(save,order.screen as Screen),pending=useRef(false);
 const chosenSlot=order.slots.find(s=>s.id===selected?.slot)?.label;
 const nextChoice=order.slots.find(s=>s.id===(lookingAt??(phase==='result'?(pass?todo[0]?.slot.id:failed[0]?.id):undefined)))??order.slots.find(s=>!parts[s.id]);
 // 2026-12-09 S08은 목록에서 고르지 않고 그림 속 관·바람 나오는 곳·펌프를 직접 만진다(PinwheelRig). 지금 만질 것 하나만 알려 준다.
 const direct=order.screen==='S08',[leak,setLeak]=useState(0);
 const touch=!direct||running||phase==='result'&&pass?null:!parts.tube||phase==='result'&&failed[0]?.id==='tube'?'tube':phase==='result'?'aim':'pump';
 const touchGuide={tube:parts.tube?{text:'공기가 관에서 막혔어. 다른 관으로 바꿔 봐.',focus:'다른 관'}:{text:'관을 끌어서 펌프 옆 빈자리에 끼워 봐.',focus:'관'},aim:{text:'바람이 날개를 빗나갔어. 바람 나오는 곳을 돌려 봐.',focus:'바람 나오는 곳'},pump:{text:'펌프 손잡이를 꾹 눌러 봐.',focus:'펌프 손잡이'}};
 // One instruction for the whole bench; it is shown in the activity footer's single guide row.
 // 통과하고 두 재료를 다 시험했으면 빛나는 전달 단추가 할 일을 알려 주므로, 안내에는 시험에서 본 것(success)만 적는다(2026-12-22 한 화면 글 줄이기).
 // 실패했을 때도 까닭(본 것 + 고칠 방향)은 이 한 줄에만 적는다. 작업대 안에 같은 글을 상자로 또 적지 않고, 고칠 자리는 그림의 ↻와 빛나는 재료 줄이 알려 준다.
 // 그 자리의 두 재료를 이미 다 시험해 봤으면(비교하려고 일부러 끼운 재료) 고칠 방향은 빼고 본 것만 적는다.
 const seenBoth=(slot:string)=>order.slots.find(s=>s.id===slot)!.choices.every(c=>tested.includes(`${slot}:${c.id}`));
 const guide:{text:string;focus?:string}=running?{text:order.watch}:touch?touchGuide[touch]:chosenSlot?{text:`그림 속 ${chosenSlot} 자리를 눌러 끼워 봐.`,focus:`${chosenSlot} 자리`}:phase==='result'&&pass&&!lookingAt?(delivered?{text:`${order.name}의 부탁을 해결했어! 이 발견을 새 의뢰에도 써 봐.`,focus:'새 의뢰'}:!compared?{text:`${todo[0].choice.label}도 같은 조건으로 시험해 봐.`,focus:todo[0].choice.label}:!canDeliver?{text:`${order.success} 탐구 기록을 먼저 완성해 줘.`}:{text:order.success}):phase==='result'&&!pass&&!lookingAt&&nextChoice?{text:seenBoth(failed[0].id)?seenOnly(failed[0].feedback):failed[0].feedback}:nextChoice?{text:`${nextChoice.label}에 쓸 재료를 그림 위로 끌어다 놓아 봐.`,focus:nextChoice.label}:{text:`부품을 다 끼웠어. 「${order.trial}」을 눌러 봐.`,focus:order.trial};
 useEffect(()=>{onGuide?.(guide.text,guide.focus);},[guide.text,guide.focus,onGuide]);
 useEffect(()=>{
  if(!running)return;
  const timer=setTimeout(()=>{setPhase('result');pending.current=false;playSound(pass?'success':'retry');ran.current.push(key(parts));setTested(t=>[...new Set([...t,...order.slots.filter(x=>parts[x.id]).map(x=>`${x.id}:${parts[x.id]}`)])]);},save.settings.reducedMotion?450:order.screen==='S08'?3200:1600);
  return()=>{clearTimeout(timer);pending.current=false;};
 },[running,pass,save.settings.reducedMotion]);
 function place(slot:string,id:string){
  if(running||!order.slots.find(s=>s.id===slot)?.choices.some(c=>c.id===id))return;
  setSelected(null);
  setLookingAt(null);
  if(parts[slot]===id)return;
  const next={...parts,[slot]:id};setParts(next);setPhase(reasonSlot&&ran.current.includes(key(next))?'result':'build');setDelivered(false);playSound('drop');
  setPop(slot);clearTimeout(popTimer.current);popTimer.current=window.setTimeout(()=>setPop(null),700);
  dispatch({type:'makerDraft',screen:order.screen,parts:next});
 }
 function run(){if(!ready||selected||running||pending.current)return;pending.current=true;setLookingAt(null);setAttempts(n=>n+1);setPhase('running');playSound('experiment');}
 // S08: 그림 속 펌프를 누른다. 바람 나오는 곳은 보이는 방향 그대로 시험한다(아직 안 만졌으면 위쪽). 관이 없으면 공기가 새는 모습만 보여 준다.
 function pump(){
  if(running||pending.current)return;
  if(!parts.tube){setLeak(n=>n+1);playSound('air');return;}
  if(!parts.aim){const next={...parts,aim:'away'};setParts(next);dispatch({type:'makerDraft',screen:order.screen,parts:next});}
  pending.current=true;setAttempts(n=>n+1);setPhase('running');playSound('experiment');
 }
 function deliver(){
  if(delivered||!canDeliver||selected||phase!=='result'||!pass||!compared)return;
  if(reasonSlot&&!asking){setWrongReason('');askedAt.current=performance.now();setAsking(true);return;}
  dispatch({type:'deliver',screen:order.screen,parts,attempts});setDelivered(true);playSound('deliver');
 }
 // 연타: 전달 단추를 두 번 누른 손가락이 막 열린 창의 보기에 닿아도 고른 것으로 치지 않는다.
 function giveReason(option:string){if(performance.now()-askedAt.current<450)return;if(option===reasonSlot?.why?.answer){setAsking(false);deliver();}else{setWrongReason(option);playSound('retry');}}
 const resultDetails=<div className="maker-result-list">{results.map(r=><p key={r.id} className={r.pass?'pass':'fix'}><b>{order.slots.find(s=>s.id===r.id)!.label}</b><span>{r.feedback}</span></p>)}</div>;
 return <section className="maker-mission" data-screen={order.screen} aria-label="주문 제작 작업대">
  <header className="maker-order">
   <img src={order.npc==='moru'?'/assets/generated/companion.webp':`/assets/characters/${order.npc}.webp`} alt=""/>
   <div className="maker-order-text"><h2>{order.title}{delivered&&<span className="maker-delivered-mark"> · 전달 ✓</span>}</h2><p className="maker-request">“{delivered?order.thanks:order.request}”</p></div>
   <button className="maker-condition-button" onClick={()=>setDetail('conditions')}>시험 조건</button>
  </header>
  <div className="maker-layout">
   <div className={`maker-scene ${drag?'is-drop-ready':''} ${running?'is-testing':''} ${phase==='result'?(pass?'trial-pass':'trial-fail'):''}`} data-parts={Object.entries(parts).map(([k,v])=>`${k}-${v}`).join(' ')}>
    <Apparatus order={order} parts={parts} active={phase!=='build'} phase={phase} place={place} onPump={pump} leak={leak} touch={touch}/>
    {!direct&&<svg className="maker-hotspots" viewBox="0 0 500 260" aria-label="그림 속 부품 자리">{order.slots.map(s=>{
     const part=s.choices.find(c=>c.id===parts[s.id]),result=results.find(r=>r.id===s.id)!,spot=HOTSPOTS[order.screen]?.[s.id]??{rects:[[60,30,380,200]] as Rect[],tag:[250,30] as [number,number]};
     const target=!running&&(selected?.slot===s.id||drag?.slot===s.id),tag=target?`${s.label}에 놓기`:`${s.label}${!part?' ＋':phase==='result'?(result.pass?' ✓':' ↻'):''}`;
     return <g key={s.id} data-slot={s.id} className={`maker-socket ${part?'fitted':''} ${phase==='result'&&!result.pass?'needs-fix':''} ${target?'is-target':''} ${pop===s.id?'just-placed':''}`} role="button" tabIndex={running?-1:0} aria-disabled={running||undefined} data-next-action={selected?.slot===s.id||undefined} aria-label={`${s.label} 자리${part?': '+part.label:''}`} onClick={()=>activate(s.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate(s.id);}}}>
      {spot.hit&&<rect className="maker-socket-hit" x={spot.hit[0]} y={spot.hit[1]} width={spot.hit[2]} height={spot.hit[3]}/>}
      {spot.rects.map(([x,y,w,h])=><rect key={`${x},${y}`} className="maker-socket-area" x={x} y={y} width={w} height={h} rx="14"/>)}
      <g className="maker-socket-tag" transform={`translate(${spot.tag[0]} ${spot.tag[1]})`}><rect x={-(tag.length*8+16)} y="-15" width={tag.length*16+32} height="30" rx="15"/><text textAnchor="middle" dy="6">{tag}</text></g>
     </g>;
    })}</svg>}
   </div>
   {(!direct||phase==='result'&&pass)&&<div className="maker-controls">
    {!direct&&<div className="maker-fields">{order.object&&<ObjectMatter object={order.object}/>}{order.slots.map(s=><fieldset key={s.id}><legend className="sr-only">{s.label}</legend><div className="maker-choice-row" data-choose={!running&&!selected&&nextChoice?.id===s.id||undefined}><span className="maker-choice-label" aria-hidden="true">{s.label}</span>{s.choices.map(c=><button key={c.id} data-fitted={parts[s.id]===c.id||undefined} disabled={running} aria-pressed={selected?.slot===s.id&&selected.id===c.id} onPointerDown={e=>grabChoice(e,s.id,c.id)} onPointerMove={moveChoice} onPointerUp={dropChoice} onPointerCancel={()=>{grabbed.current=null;setDrag(null);}} onClick={()=>{if(suppressClick.current){suppressClick.current=false;return;}setLookingAt(s.id);setSelected(current=>current?.slot===s.id&&current.id===c.id?null:{slot:s.id,id:c.id});}}>{order.screen==='S02'&&choiceArt[`${s.id}:${c.id}`]?<img className="maker-choice-art" src={choiceArt[`${s.id}:${c.id}`]} alt="" aria-hidden="true" draggable={false}/>:<i style={chipStyle(s.id,c.id,c.color)} aria-hidden="true"/>}<span>{c.label}</span>{parts[s.id]===c.id&&<b className={`maker-fitted-mark${phase==='result'&&!results.find(r=>r.id===s.id)!.pass?' fix':''}`} aria-label="끼움">{phase==='result'?(results.find(r=>r.id===s.id)!.pass?'✓':'↻'):'●'}</b>}</button>)}</div></fieldset>)}{phase==='result'&&!pass&&<div className="maker-fix-list"><div className="maker-failure-compact"><p>고칠 부품 {failed.length}개</p><button onClick={()=>setDetail('result')}>원인 보기</button></div></div>}</div>}
    <div className="maker-actions">{phase==='result'&&pass?<button className="primary maker-deliver" disabled={delivered||!canDeliver||!!selected||!compared} data-next-action={!delivered&&canDeliver&&!selected&&!lookingAt&&compared||undefined} onClick={deliver}>{delivered?`${order.name}에게 전달했어 ✓`:!canDeliver?'먼저 탐구 기록을 완성해 줘':!compared?'두 재료를 모두 시험해 봐':`${order.name}에게 전달하기 →`}</button>:<button className="primary" disabled={!ready||running||!!selected} data-next-action={ready&&phase==='build'&&!selected&&!lookingAt||undefined} onClick={run}>{running?'시험 중…':order.trial}</button>}{!direct&&<button className="secondary" disabled={running||(!selected&&missing===order.slots.length)} onClick={()=>{setParts({});setPhase('build');setDelivered(false);setSelected(null);setLookingAt(null);}}>부품 비우기</button>}</div>
   </div>}
  </div>
  {drag&&createPortal(<div className="maker-drag-ghost" style={{left:drag.x,top:drag.y}} aria-hidden="true">{(()=>{const c=order.slots.find(x=>x.id===drag.slot)!.choices.find(x=>x.id===drag.id)!;return <><i style={chipStyle(drag.slot,c.id,c.color)}/><span>{c.label}</span></>;})()}</div>,document.body)}
  {detail&&<Modal title={detail==='conditions'?'의뢰와 시험 조건':'시험 결과'} className="maker-detail-dialog" onClose={()=>setDetail(null)}><h2>{detail==='conditions'?'의뢰와 시험 조건':'시험 결과'}</h2>{detail==='conditions'?<><p>{order.request}</p><p>{order.watch}</p><p>{order.note}</p></>:resultDetails}<button className="primary full" onClick={()=>setDetail(null)}>작업대로 돌아가기</button></Modal>}
  {asking&&reasonSlot?.why&&<Modal title="시험 기록 보고 고르기" className="maker-detail-dialog maker-reason-dialog" onClose={()=>setAsking(false)}><h2>{reasonSlot.why.ask}</h2>
   <div className="evidence-card">{order.same&&<small>{order.same}</small>}{reasonSlot.choices.map(c=><p key={c.id}><b>{c.label}:</b> {c.seen}</p>)}</div>
   <div className="stack" role="group" aria-label="고른 까닭" data-next-action="true">{reasonSlot.why.options.map(o=><Choice key={o} selected={wrongReason===o} wrong onClick={()=>giveReason(o)}>{o}</Choice>)}</div>
   {wrongReason&&<p className="assignment-feedback" role="alert">시험에서 본 것을 골라요.</p>}
  </Modal>}
 </section>;
}

// 지붕 위로 떨어지는 빗줄기 자리(viewBox 500×260).
const RAIN:[number,number][]=[[155,2],[219,-6],[284,4],[349,-2],[187,30],[252,22],[317,34],[381,26]];
type Rect=[number,number,number,number];
// 그림(viewBox 500×260) 속 부품 자리: 끼울 곳을 그림에서 바로 누르거나 재료를 끌어다 놓는다. tag는 자리 이름표 위치.
const HOTSPOTS:Record<string,Record<string,{rects:Rect[];tag:[number,number];hit?:Rect}>>={
 S02:{roof:{rects:[[100,24,300,104]],tag:[250,18]},support:{rects:[[124,108,54,118],[324,108,54,118]],tag:[151,238],hit:[124,124,254,102]}},
};

// Painted swatches for choices that are real materials. Neutral A/B choices (cups, tubes) stay plain so the picture does not give the answer away.
const choiceArt:Record<string,string>={'roof:cloth':'/assets/generated/cards/maker-cloth.webp','roof:plastic':'/assets/generated/cards/maker-plastic.webp','support:rubber':'/assets/generated/cards/maker-rubber.webp','support:metal':'/assets/generated/cards/maker-metal.webp'};
const chipStyle=(slot:string,id:string,color:string)=>{const src=choiceArt[`${slot}:${id}`];return src?{background:`${color} url(${src}) center/cover`}:{background:color};};

type NextTouch='tube'|'aim'|'pump'|null;
function Apparatus({order,parts,active,phase,place,onPump,leak,touch}:{order:MakerOrder;parts:Record<string,string>;active:boolean;phase:string;place:(slot:string,id:string)=>void;onPump:()=>void;leak:number;touch:NextTouch}){
 const art=(slot:string)=>choiceArt[`${slot}:${parts[slot]}`];
 const color=(slot:string)=>order.slots.find(s=>s.id===slot)?.choices.find(c=>c.id===parts[slot])?.color??'#eff7ed';
 const star='M250 125 L259 147 L283 149 L265 165 L270 189 L250 177 L230 189 L235 165 L217 149 L241 147Z';
 if(order.screen==='S02'){
  // 2026-11-21: 실제 재료 그림(scripts/prepare-picture-cards.mjs)으로 지붕과 받침을 그린다. 플라스틱 판은 비쳐 보이게, 막대는 막대 그림으로(고무는 시험 때 휜다).
  // 지붕 아래에는 젖으면 안 되는 연구 수첩을 둔다(전에는 별 장식이라 무엇을 지키는지 알 수 없었다).
  const bends=active&&parts.support==='rubber',leaks=active&&parts.roof==='cloth',bent='M151 222 Q168 171 140 114 M351 222 Q370 169 339 137';
  const rod=parts.support?`/assets/generated/cards/maker-${parts.support}-v.webp`:null,roof='M105 103 L250 49 L395 103 L387 119 H113Z';
  return <svg className="maker-apparatus" viewBox="0 0 500 260" role="img" aria-label="지붕 아래 젖으면 안 되는 연구 수첩과 지붕을 받치는 막대">
   <ellipse cx="250" cy="230" rx="187" ry="16" fill="#557d5a" opacity=".16"/>
   <defs>{art('roof')&&<pattern id="maker-tex-roof" patternUnits="userSpaceOnUse" width="500" height="260"><image href={art('roof')} x="95" y="40" width="310" height="90" preserveAspectRatio="xMidYMid slice"/></pattern>}<clipPath id="maker-roof-clip"><path d={roof}/></clipPath></defs>
   <image href="/assets/generated/maker/plank.webp" x="80" y="204" width="340" height="52" preserveAspectRatio="none"/>
   <image href="/assets/generated/cards/notebook.webp" x="219" y="138" width="62" height="86" preserveAspectRatio="xMidYMax meet" opacity={leaks?.75:1}/>
   {/* 2026-12-07 이름표는 수첩 아래 받침판 위에 둔다(수첩 위에 있을 때는 기운 지붕과 떨어지는 물방울에 가려졌다). */}
   <text className="maker-keep-dry" x="250" y="247" textAnchor="middle" fontSize="13" fontWeight="700" fill="#3a4a33" stroke="#fffaf0" strokeWidth="4" paintOrder="stroke">젖으면 안 돼요</text>
   {bends||!rod?<><path d={bends?bent:'M151 222 V113 M351 222 V113'} fill="none" stroke="#54706b" strokeWidth="18" strokeLinecap="round"/><path d={bends?bent:'M151 222 V113 M351 222 V113'} fill="none" stroke={color('support')} strokeWidth="12" strokeLinecap="round"/></>
    :<>{[151,351].map(x=><image key={x} href={rod} x={x-11} y="110" width="22" height="114" preserveAspectRatio="none"/>)}</>}
   <g transform={bends?'rotate(7 250 113)':undefined}>
    {parts.roof==='plastic'?<><path d={roof} fill="#dff3f8" fillOpacity=".5"/><path d={roof} fill="url(#maker-tex-roof)" opacity=".75"/><path d="M140 96 L250 58 M175 104 L262 72" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".8" clipPath="url(#maker-roof-clip)"/></>
     :<path d={roof} fill={art('roof')?'url(#maker-tex-roof)':color('roof')}/>}
    {/* 2026-12-07 수건 천: 빗물이 얼룩으로 번지며 스며들고, 아랫면에 맺혀 떨어진다. */}
    {leaks&&<><g clipPath="url(#maker-roof-clip)"><path className="maker-soak-all" d={roof} fill="#1f3a66" opacity=".26"/>
     {[[165,97,30],[250,76,34],[332,96,30],[208,106,26],[292,107,26]].map(([cx,cy,rx],i)=><ellipse key={i} className="maker-soak" style={{animationDelay:`${i*.12}s`}} cx={cx} cy={cy} rx={rx} ry={rx*.45} fill="#16305c" opacity=".34"/>)}</g>
     {[170,250,330].map((x,i)=><image key={x} className="maker-bead" style={{animationDelay:`${i*.3}s`}} href="/assets/generated/cards/raindrop.webp" x={x-6} y="116" width="12" height="18"/>)}</>}
    <path d={roof} fill="none" stroke="#54706b" strokeWidth="5" strokeLinejoin="round"/>
   </g>
   {/* 2026-12-01: 비·새는 물·흘러내린 물을 빗방울 그림으로 그린다(전에는 점선 막대였다). */}
   {active&&<>{RAIN.map(([x,y],i)=><image key={i} className="maker-rain" style={{animationDelay:`${-(i%4)*.17}s`}} href="/assets/generated/cards/rainstreak.webp" x={x-5} y={y} width="10" height="36"/>)}
    {(leaks?[[215,128],[285,150],[215,176],[285,196]]:[[112,126],[389,140],[112,166],[389,180]]).map(([x,y],i)=><image key={`d${i}`} className="maker-rain drip" style={{animationDelay:`${-i*.2}s`}} href="/assets/generated/cards/raindrop.webp" x={x-6} y={y} width="12" height="18"/>)}
    {leaks&&<image href="/assets/generated/cards/rainsplash.webp" x="205" y="196" width="90" height="32" preserveAspectRatio="xMidYMax meet"/>}</>}
  </svg>;
 }
 if(order.screen==='S08')return <PinwheelRig order={order} parts={parts} phase={phase} place={place} onPump={onPump} leak={leak} touch={touch}/>;
 const clear=active&&parts.window==='clear',wet=active&&order.screen==='S10'&&parts.body==='wood';
 return <svg className="maker-apparatus" viewBox="0 0 500 260" role="img" aria-label="별이 들어 있는 시험 상자와 모서리를 누르는 장치">
  <ellipse cx="248" cy="225" rx="164" ry="13" fill="#557d5a" opacity=".16"/>
  <rect x="139" y="74" width="221" height="141" rx="12" fill={color('body')} stroke="#5a7d73" strokeWidth="7"/>
  <rect x="175" y="109" width="148" height="83" rx="8" fill={clear?'#cae8e2':color('window')} stroke="#5a7d73" strokeWidth="5"/>
  {clear&&<path d={star} fill="#f0ca63" stroke="#a08849" strokeWidth="2" transform="translate(0 -4)"/>}
  {active&&<path d="M39 150 L170 138 V163Z" fill="#ffe58f" opacity=".82"/>}
  <rect x="127" y="177" width="27" height="40" rx={parts.edge==='rubber'?10:2} fill={color('edge')} stroke="#496c64" strokeWidth="3"/>
  <rect className={parts.edge==='rubber'?'maker-press-cap':undefined} x="347" y="177" width="27" height="40" rx={parts.edge==='rubber'?10:2} fill={color('edge')} stroke="#496c64" strokeWidth="3"/>
  {active&&parts.edge==='rubber'&&<path d="M363 184 V210" fill="none" stroke="#714c46" strokeWidth="2" strokeDasharray="3 4"/>}
  {active&&<g className={`maker-press-tool ${parts.edge==='rubber'?'yields':'firm'}`}><path d="M382 197 H457" stroke="#80725f" strokeWidth="12"/><rect x="376" y="174" width="12" height="45" rx="3" fill="#9c896d"/></g>}
  {active&&order.screen==='S10'&&<path className="maker-flow-line" d="M155 2 V68 M219 3 V66 M290 1 V64 M347 5 V69" stroke="#4faed8" strokeWidth="5" strokeDasharray="8 14"/>}
  {wet&&<path d="M155 89 Q174 105 202 91 Q220 82 238 94 Q272 105 298 88 L299 78 H155Z" fill="#75613d" opacity=".52"/>}
 </svg>;
}

// 2026-12-09 S08 직접 조작: 목록에서 고르지 않고 그림 속 물건을 만진다. 좌표는 장치 그림의 viewBox(500×260).
// 관은 꽂이에서 끌어(또는 눌러) 펌프 옆 빈자리에 끼우고, 바람 나오는 곳은 끌어서(또는 눌러서) 위쪽↔날개 쪽으로 돌리고, 펌프 손잡이를 눌러 시험한다.
// 두 관은 겉으로 같아 보이고, 막힌 관의 마개는 시험해서 흰 점이 멈춘 것을 본 뒤에만 보인다. 움직임은 maker-mission.css의 s08-*.
const GAP:[number,number]=[132,193],JOINT:[number,number]=[196,100],RACK:Record<string,number>={blocked:236,open:288},STEEL='#dfe8e3';
const pipe=(d:string,color:string)=><><path d={d} fill="none" stroke="#3f6164" strokeWidth="27" strokeLinejoin="round"/><path d={d} fill="none" stroke={color} strokeWidth="19" strokeLinejoin="round"/><path d={d} fill="none" stroke="#fff" strokeWidth="9" strokeLinejoin="round" opacity=".28"/><path d={d} fill="none" stroke="#fff" strokeWidth="3" strokeLinejoin="round" opacity=".5"/></>;
const arrow=(d:string)=><><path d={d} fill="none" stroke="#fffdf4" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round"/><path d={d} fill="none" stroke="#d89a2b" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/></>;
const sticker=(letter:string)=><><rect x="-8.5" y="-8.5" width="17" height="17" rx="5" fill="#fffdf4" stroke="#3f6164" strokeWidth="1.5"/><text y="5" textAnchor="middle" fontSize="13" fontWeight="800" fill="#33494a">{letter}</text></>;
const nearGap=(x:number,y:number)=>Math.hypot(x-GAP[0],y-GAP[1])<70;
// 손가락이 가리키는 쪽으로 바람 나오는 곳을 돌린다: -90°(위쪽)~0°(날개 쪽).
const swing=(x:number,y:number)=>{const a=Math.atan2(y-JOINT[1],x-JOINT[0])*180/Math.PI;return Math.min(0,Math.max(-90,a>135?-90:a));};
function PinwheelRig({order,parts,phase,place,onPump,leak,touch}:{order:MakerOrder;parts:Record<string,string>;phase:string;place:(slot:string,id:string)=>void;onPump:()=>void;leak:number;touch:NextTouch}){
 // 3D 바람개비가 그려지면 그림 바람개비를 숨긴다. WebGL을 못 쓰거나 끊기면 그림이 그대로 나온다.
 const [solid,setSolid]=useState(false),[drag,setDrag]=useState<{id:string;x:number;y:number}|null>(null),[known,setKnown]=useState(false);
 const svg=useRef<SVGSVGElement>(null),grab=useRef<{id:string;x:number;y:number;dx:number;dy:number;moved:boolean}|null>(null),skip=useRef(false);
 const [tubes,aims]=order.slots,active=phase!=='build',busy=phase==='running',blocked=parts.tube==='blocked',open=parts.tube==='open',fan=parts.aim==='fan',spin=active&&open&&fan,live=active&&!drag;
 useEffect(()=>{if(phase==='result'&&blocked)setKnown(true);},[phase,blocked]);
 const at=(e:React.PointerEvent)=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());return [p.x,p.y];};
 function down(e:React.PointerEvent<SVGGElement>,id:string,center?:[number,number]){if(busy||e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);const [x,y]=at(e);grab.current={id,x:e.clientX,y:e.clientY,dx:center?center[0]-x:0,dy:center?center[1]-y:0,moved:false};}
 function move(e:React.PointerEvent){const g=grab.current;if(!g)return;if(!g.moved&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<8)return;g.moved=true;const [x,y]=at(e);setDrag({id:g.id,x:x+g.dx,y:y+g.dy});}
 // 끌다 놓으면 가까운 자리에 붙는다. 빈자리에서 먼 곳에 놓은 관은 있던 자리로 돌아간다. 끌기 뒤에 따라오는 click은 한 번 흘려보낸다.
 function up(e:React.PointerEvent){const g=grab.current;grab.current=null;setDrag(null);if(!g?.moved)return;skip.current=true;setTimeout(()=>{skip.current=false;},0);const [x,y]=at(e);
  if(g.id==='aim')place('aim',swing(x,y)>-45?'fan':'away');else if(nearGap(x+g.dx,y+g.dy))place('tube',g.id);}
 const cancel=()=>{grab.current=null;setDrag(null);};
 const press=(run:()=>void)=>({role:'button',tabIndex:busy?-1:0,'aria-disabled':busy||undefined,onClick:()=>{if(skip.current)skip.current=false;else if(!busy)run();},onKeyDown:(e:React.KeyboardEvent)=>{if((e.key==='Enter'||e.key===' ')&&!busy){e.preventDefault();run();}}});
 const turning=drag?.id==='aim',deg=turning?swing(drag.x,drag.y):fan?0:-90,aimed=aims.choices.find(c=>c.id===(fan?'fan':'away'))!;
 const riser='M168 193 H176 Q196 193 196 173 V100',flow=blocked?'M84 193 H121':'M84 193 H176 Q196 193 196 173 '+(fan?'V100 H284':'V22');
 const jets=fan?['M271 100 H336','M270 95 L330 82','M270 105 L330 118']:['M196 25 V-9','M192 26 L181 -7','M200 26 L211 -7'];
 const pump=<image href="/assets/generated/air-pump.webp" x="22" y="42" width="70" height="180"/>;
 const mark=(x:number,y:number,text:string,tail:string)=><g transform={`translate(${x} ${y})`}><g className="s08-mark"><path d={tail} fill="#c4572b"/><rect x={-(text.length*7+19)} y="-15" width={text.length*14+38} height="30" rx="15" fill="#fff2e4" stroke="#c4572b" strokeWidth="2.5"/><path d={`M${-(text.length*7+10)} -5.5 l11 11 m0 -11 l-11 11`} fill="none" stroke="#c4572b" strokeWidth="3.5" strokeLinecap="round"/><text x="8" y="5" textAnchor="middle" fontSize="14" fontWeight="800" fill="#8b421b">{text}</text></g></g>;
 return <><Suspense fallback={null}><Pinwheel3D spinning={spin} onReady={()=>setSolid(true)} onLost={()=>setSolid(false)}/></Suspense><svg ref={svg} className="maker-apparatus s08-rig" data-flow={active?(blocked?'blocked':'open'):undefined} data-touch={touch??undefined} viewBox="0 0 500 260" role="group" aria-label="펌프에서 관을 거쳐 바람개비로 이어지는 장치">
  <defs><clipPath id="s08-rod"><rect x="0" y="0" width="120" height="91.5"/></clipPath><clipPath id="s08-body"><rect x="0" y="91" width="120" height="140"/></clipPath></defs>
  <ellipse cx="251" cy="228" rx="186" ry="15" fill="#557d5a" opacity=".16"/>
  {pipe(riser,STEEL)}<rect x="164" y="178" width="9" height="30" rx="3" fill="#6f8f93" stroke="#3f6164" strokeWidth="2"/>
  <path d="M196 42 A58 58 0 0 1 254 100" fill="none" stroke="#5f8a86" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 8" opacity=".55"/>
  {(!parts.tube||drag&&!turning)&&<rect className={`s08-gap ${drag&&!turning&&nearGap(drag.x,drag.y)?'is-target':''}`} x="93" y="179.5" width="71" height="27" rx="6"/>}
  <rect x="216" y="226" width="92" height="18" rx="5" fill="#a97c48" stroke="#7a5a33" strokeWidth="2"/>
  {tubes.choices.map(c=>{const fitted=parts.tube===c.id,held=drag?.id===c.id,flat=held?nearGap(drag.x,drag.y):fitted,[x,y]:[number,number]=held?[drag.x,drag.y]:fitted?GAP:[RACK[c.id],192];
   return <g key={c.id} className={`s08-grab s08-tube ${held?'is-dragging':''} ${!fitted&&touch==='tube'?'is-hint':''}`} style={{transform:`translate(${x}px,${y}px)`}} {...press(()=>place('tube',c.id))} aria-pressed={fitted} aria-label={`${c.label}${fitted?' 끼움':''}`} onPointerDown={e=>down(e,c.id,[x,y])} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}>
    <g className="s08-wig"><g className="s08-turn" style={{transform:`rotate(${flat?0:-90}deg)`}}>
     <rect className="s08-hit" x="-45" y="-27" width="90" height="54"/>
     {pipe('M-36 0 H36',c.color)}{[-41,34].map(px=><rect key={px} x={px} y="-15" width="7" height="30" rx="2.5" fill="#6f8f93" stroke="#3f6164" strokeWidth="2"/>)}
     {known&&c.id==='blocked'&&<rect className="s08-plug" x="-6" y="-10.5" width="12" height="21" rx="3" fill="#7a493c" stroke="#4f2e25" strokeWidth="2"/>}
     <g transform="translate(21 0)"><g className="s08-turn" style={{transform:`rotate(${flat?0:90}deg)`}}>{sticker(c.label.slice(-1))}</g></g>
     <rect className="s08-focus" x="-44" y="-18" width="88" height="36" rx="9"/>
    </g></g>
   </g>;})}
  <rect x="212" y="232" width="100" height="16" rx="6" fill="#c89b63" stroke="#7a5a33" strokeWidth="2" style={{pointerEvents:'none'}}/>
  <g className={`s08-grab s08-arm ${turning?'is-dragging':''}`} style={{transform:`rotate(${deg}deg)`,transformOrigin:'196px 100px'}} {...press(()=>place('aim',fan?'away':'fan'))} aria-label={`${aims.label}: ${aimed.label}`} onPointerDown={e=>down(e,'aim')} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}>
   <rect className="s08-hit" x="176" y="74" width="104" height="52"/>
   {pipe('M196 100 H242',STEEL)}
   <path transform="translate(240 100)" d="M0 -13 L20 -8 L27 -4 V4 L20 8 L0 13Z" fill="#d7b25c" stroke="#7a6230" strokeWidth="2.5" strokeLinejoin="round"/>
   <circle cx="196" cy="100" r="15" fill="#6f8f93" stroke="#3f6164" strokeWidth="2.5"/><circle cx="196" cy="100" r="5" fill="#d7b25c" stroke="#7a6230" strokeWidth="1.5"/>
   <rect className="s08-focus" x="178" y="81" width="96" height="38" rx="10"/>
  </g>
  {/* 손잡이와 막대만 위아래로 움직이고 몸통은 그대로다(같은 그림을 둘로 잘라 쓴다). */}
  <g className="s08-grab" {...press(onPump)} aria-label="펌프 손잡이 누르기">
   <rect className="s08-hit" x="12" y="34" width="86" height="194"/>
   <g clipPath="url(#s08-rod)"><g key={leak} className={`s08-handle ${leak?'puffed':''}`}>{pump}</g></g><g clipPath="url(#s08-body)">{pump}</g>
   <rect x="78" y="183" width="11" height="20" rx="3" fill="#6f8f93" stroke="#3f6164" strokeWidth="2"/>
   <rect className="s08-focus" x="16" y="38" width="80" height="188" rx="12"/>
  </g>
  {leak>0&&!parts.tube&&<g key={leak} className="s08-leak" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeDasharray="8 6"><path d="M96 193 H146"/><path d="M96 188 L138 174"/><path d="M96 198 L138 212"/></g>}
  {live&&<path className="s08-air" d={flow} fill="none" stroke="#fff" strokeWidth="6.5" strokeLinecap="round" strokeDasharray="0.1 15.9"/>}
  {/* 공기 점은 관 속을 지나므로, 끼운 관의 이름 딱지는 점 위에 다시 그린다. */}
  {live&&parts.tube&&<g transform={`translate(${GAP[0]+21} ${GAP[1]})`}>{sticker(tubes.choices.find(c=>c.id===parts.tube)!.label.slice(-1))}</g>}
  {!solid&&<><ellipse cx="370" cy="228" rx="30" ry="7" fill="#4e726d"/>
  <path d="M370 112 V226" stroke="#3f6164" strokeWidth="11" strokeLinecap="round"/><path d="M370 112 V226" stroke="#6f9a93" strokeWidth="7" strokeLinecap="round"/><path d="M368 114 V224" stroke="#fff" strokeWidth="2" opacity=".35"/>
  <circle cx="374" cy="107" r="64" fill="#2f4a45" opacity=".1"/>
  <g className={spin?'s08-spin':''} style={{transformOrigin:'370px 100px'}}>
   <image href="/assets/generated/maker/pinwheel.webp" x="296" y="26" width="148" height="148"/>
  </g></>}
  {live&&open&&<g className="s08-jet" fill="none" strokeLinecap="round">{jets.map(d=><path key={d} d={d} stroke="#4f8f98" strokeWidth="6" opacity=".3"/>)}{jets.map(d=><path key={'w'+d} className="s08-streak" d={d} stroke="#fff" strokeWidth="3.5" strokeDasharray="8 6"/>)}</g>}
  {spin&&!drag&&<path className="s08-whirl" d="M417 49 Q437 63 441 81 M416 151 Q434 142 440 128 M323 151 Q305 138 299 119" fill="none" stroke="#678c83" strokeWidth="4" strokeLinecap="round"/>}
  {/* 시험 결과는 글 대신 그림에서: 막힌 곳, 빗나간 바람에 표시를 붙인다. */}
  {phase==='result'&&!drag&&blocked&&mark(132,156,'막혔어요','M-7 13 L0 23 L7 13Z')}
  {phase==='result'&&!drag&&open&&!fan&&mark(262,22,'빗나갔어요','M-52 -7 L-62 0 L-52 7Z')}
  {/* 지금 만질 것 하나에만 화살표를 띄운다. */}
  {!drag&&touch==='tube'&&<g className="s08-hint">{arrow('M214 238 Q184 246 150 216 M153 230 L150 216 L164 218')}</g>}
  {!drag&&touch==='aim'&&<g className="s08-hint">{arrow('M226 44 A64 64 0 0 1 256 78 M260 64 L256 78 L244 70')}</g>}
  {touch==='pump'&&<g className="s08-hint s08-bob">{arrow('M57 4 V26 M47 16 L57 27 L67 16')}</g>}
 </svg></>;
}
