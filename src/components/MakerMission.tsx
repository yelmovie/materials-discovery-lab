import {lazy,Suspense,useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {makerOrders,evaluateOrder,type MakerOrder} from '../domain/maker';
import {canCompleteInvestigation,type Screen} from '../domain/model';
import {useGame} from '../state/GameContext';
import {playSound} from '../services/audio';
import {Modal} from './Modal';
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
 const nextChoice=order.slots.find(s=>s.id===(lookingAt??(phase==='result'&&!pass?failed[0]?.id:undefined)))??order.slots.find(s=>!parts[s.id]);
 // One instruction for the whole bench; it is shown in the activity footer's single guide row.
 const guide:{text:string;focus?:string}=running?{text:order.watch}:chosenSlot?{text:`그림 속 ${chosenSlot} 자리를 눌러 끼워 봐.`,focus:`${chosenSlot} 자리`}:phase==='result'&&pass&&!lookingAt?(delivered?{text:`${order.name}의 부탁을 해결했어! 이 발견을 새 의뢰에도 써 봐.`,focus:'새 의뢰'}:!canDeliver?{text:`${order.success} 탐구 기록을 먼저 완성해 줘.`}:{text:`${order.success} 「${order.name}에게 전달하기」를 눌러.`,focus:`${order.name}에게 전달하기`}):phase==='result'&&!pass&&!lookingAt&&nextChoice?{text:`결과를 읽고 ${nextChoice.label} 재료를 바꿔 봐.`,focus:nextChoice.label}:nextChoice?{text:`${nextChoice.label}에 쓸 재료를 그림 위로 끌어다 놓아 봐.`,focus:nextChoice.label}:{text:`부품을 다 끼웠어. 「${order.trial}」을 눌러 봐.`,focus:order.trial};
 useEffect(()=>{onGuide?.(guide.text,guide.focus);},[guide.text,guide.focus,onGuide]);
 useEffect(()=>{
  if(!running)return;
  const timer=setTimeout(()=>{setPhase('result');pending.current=false;playSound(pass?'success':'retry');},save.settings.reducedMotion?450:order.screen==='S06'?2600:order.screen==='S08'?3200:1600);
  return()=>{clearTimeout(timer);pending.current=false;};
 },[running,pass,save.settings.reducedMotion]);
 function place(slot:string,id:string){
  if(running||!order.slots.find(s=>s.id===slot)?.choices.some(c=>c.id===id))return;
  setSelected(null);
  setLookingAt(null);
  if(parts[slot]===id)return;
  const next={...parts,[slot]:id};setParts(next);setPhase('build');setDelivered(false);playSound('drop');
  setPop(slot);clearTimeout(popTimer.current);popTimer.current=window.setTimeout(()=>setPop(null),700);
  dispatch({type:'makerDraft',screen:order.screen,parts:next});
 }
 function run(){if(!ready||selected||running||pending.current)return;pending.current=true;setLookingAt(null);setAttempts(n=>n+1);setPhase('running');playSound('experiment');}
 function deliver(){
  if(delivered||!canDeliver||selected||phase!=='result'||!pass)return;
  dispatch({type:'deliver',screen:order.screen,parts,attempts});setDelivered(true);playSound('deliver');
 }
 const resultDetails=<div className="maker-result-list">{results.map(r=><p key={r.id} className={r.pass?'pass':'fix'}><b>{order.slots.find(s=>s.id===r.id)!.label}</b><span>{r.feedback}</span></p>)}</div>;
 return <section className="maker-mission" data-screen={order.screen} aria-label="주문 제작 작업대">
  <header className="maker-order">
   <img src={order.npc==='moru'?'/assets/generated/companion.webp':`/assets/characters/${order.npc}.webp`} alt=""/>
   <div className="maker-order-text"><h2>{order.title}{delivered&&<span className="maker-delivered-mark"> · 전달 ✓</span>}</h2><p className="maker-request">“{delivered?order.thanks:order.request}”</p></div>
   <button className="maker-condition-button" onClick={()=>setDetail('conditions')}>시험 조건</button>
  </header>
  <div className="maker-layout">
   <div className={`maker-scene ${drag?'is-drop-ready':''} ${running?'is-testing':''} ${phase==='result'?(pass?'trial-pass':'trial-fail'):''}`} data-parts={Object.entries(parts).map(([k,v])=>`${k}-${v}`).join(' ')}>
    <Apparatus order={order} parts={parts} active={phase!=='build'} phase={phase}/>
    <svg className="maker-hotspots" viewBox="0 0 500 260" aria-label="그림 속 부품 자리">{order.slots.map(s=>{
     const part=s.choices.find(c=>c.id===parts[s.id]),result=results.find(r=>r.id===s.id)!,spot=HOTSPOTS[order.screen]?.[s.id]??{rects:[[60,30,380,200]] as Rect[],tag:[250,30] as [number,number]};
     const target=!running&&(selected?.slot===s.id||drag?.slot===s.id),tag=target?`${s.label}에 놓기`:`${s.label}${!part?' ＋':phase==='result'?(result.pass?' ✓':' ↻'):''}`;
     return <g key={s.id} data-slot={s.id} className={`maker-socket ${part?'fitted':''} ${phase==='result'&&!result.pass?'needs-fix':''} ${target?'is-target':''} ${pop===s.id?'just-placed':''}`} role="button" tabIndex={running?-1:0} aria-disabled={running||undefined} data-next-action={selected?.slot===s.id||undefined} aria-label={`${s.label} 자리${part?': '+part.label:''}`} onClick={()=>activate(s.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate(s.id);}}}>
      {spot.hit&&<rect className="maker-socket-hit" x={spot.hit[0]} y={spot.hit[1]} width={spot.hit[2]} height={spot.hit[3]}/>}
      {spot.rects.map(([x,y,w,h])=><rect key={`${x},${y}`} className="maker-socket-area" x={x} y={y} width={w} height={h} rx="14"/>)}
      <g className="maker-socket-tag" transform={`translate(${spot.tag[0]} ${spot.tag[1]})`}><rect x={-(tag.length*8+16)} y="-15" width={tag.length*16+32} height="30" rx="15"/><text textAnchor="middle" dy="6">{tag}</text></g>
     </g>;
    })}</svg>
   </div>
   <div className="maker-controls">
    <div className="maker-fields">{order.slots.map(s=><fieldset key={s.id}><legend className="sr-only">{s.label}</legend><div className="maker-choice-row" data-choose={!running&&!selected&&nextChoice?.id===s.id||undefined}><span className="maker-choice-label" aria-hidden="true">{s.label}</span>{s.choices.map(c=><button key={c.id} data-fitted={parts[s.id]===c.id||undefined} disabled={running} aria-pressed={selected?.slot===s.id&&selected.id===c.id} onPointerDown={e=>grabChoice(e,s.id,c.id)} onPointerMove={moveChoice} onPointerUp={dropChoice} onPointerCancel={()=>{grabbed.current=null;setDrag(null);}} onClick={()=>{if(suppressClick.current){suppressClick.current=false;return;}setLookingAt(s.id);setSelected(current=>current?.slot===s.id&&current.id===c.id?null:{slot:s.id,id:c.id});}}>{order.screen==='S02'&&choiceArt[`${s.id}:${c.id}`]?<img className="maker-choice-art" src={choiceArt[`${s.id}:${c.id}`]} alt="" aria-hidden="true" draggable={false}/>:<i style={chipStyle(s.id,c.id,c.color)} aria-hidden="true"/>}<span>{c.label}</span>{parts[s.id]===c.id&&<b className={`maker-fitted-mark${phase==='result'&&!results.find(r=>r.id===s.id)!.pass?' fix':''}`} aria-label="끼움">{phase==='result'?(results.find(r=>r.id===s.id)!.pass?'✓':'↻'):'●'}</b>}</button>)}</div></fieldset>)}{phase==='result'&&!pass&&<div className="maker-fix-list" aria-live="polite">{resultDetails}<div className="maker-failure-compact"><p>고칠 부품 {failed.length}개</p><button onClick={()=>setDetail('result')}>원인 보기</button></div></div>}</div>
    <div className="maker-actions">{phase==='result'&&pass?<button className="primary maker-deliver" disabled={delivered||!canDeliver||!!selected} data-next-action={!delivered&&canDeliver&&!selected&&!lookingAt||undefined} onClick={deliver}>{delivered?`${order.name}에게 전달했어 ✓`:!canDeliver?'먼저 탐구 기록을 완성해 줘':`${order.name}에게 전달하기 →`}</button>:<button className="primary" disabled={!ready||running||!!selected} data-next-action={ready&&phase==='build'&&!selected&&!lookingAt||undefined} onClick={run}>{running?'시험 중…':order.trial}</button>}<button className="secondary" disabled={running||(!selected&&missing===order.slots.length)} onClick={()=>{setParts({});setPhase('build');setDelivered(false);setSelected(null);setLookingAt(null);}}>부품 비우기</button></div>
   </div>
  </div>
  {drag&&createPortal(<div className="maker-drag-ghost" style={{left:drag.x,top:drag.y}} aria-hidden="true">{(()=>{const c=order.slots.find(x=>x.id===drag.slot)!.choices.find(x=>x.id===drag.id)!;return <><i style={chipStyle(drag.slot,c.id,c.color)}/><span>{c.label}</span></>;})()}</div>,document.body)}
  {detail&&<Modal title={detail==='conditions'?'의뢰와 시험 조건':'시험 결과'} className="maker-detail-dialog" onClose={()=>setDetail(null)}><h2>{detail==='conditions'?'의뢰와 시험 조건':'시험 결과'}</h2>{detail==='conditions'?<><p>{order.request}</p><p>{order.watch}</p><p>{order.note}</p></>:resultDetails}<button className="primary full" onClick={()=>setDetail(null)}>작업대로 돌아가기</button></Modal>}
 </section>;
}

// 지붕 위로 떨어지는 빗줄기 자리(viewBox 500×260).
const RAIN:[number,number][]=[[155,2],[219,-6],[284,4],[349,-2],[187,30],[252,22],[317,34],[381,26]];
type Rect=[number,number,number,number];
// 그림(viewBox 500×260) 속 부품 자리: 끼울 곳을 그림에서 바로 누르거나 재료를 끌어다 놓는다. tag는 자리 이름표 위치.
const HOTSPOTS:Record<string,Record<string,{rects:Rect[];tag:[number,number];hit?:Rect}>>={
 S02:{roof:{rects:[[100,24,300,104]],tag:[250,18]},support:{rects:[[124,108,54,118],[324,108,54,118]],tag:[151,238],hit:[124,124,254,102]}},
 S06:{tray:{rects:[[34,166,212,74]],tag:[140,252]},cup:{rects:[[88,58,104,140]],tag:[140,50]}},
 S08:{tube:{rects:[[92,36,116,180]],tag:[150,236]},aim:{rects:[[226,20,224,164]],tag:[370,236]}},
};

// Painted swatches for choices that are real materials. Neutral A/B choices (cups, tubes) stay plain so the picture does not give the answer away.
const choiceArt:Record<string,string>={'roof:cloth':'/assets/generated/cards/maker-cloth.webp','roof:plastic':'/assets/generated/cards/maker-plastic.webp','support:rubber':'/assets/generated/cards/maker-rubber.webp','support:metal':'/assets/generated/cards/maker-metal.webp','tray:solid':'/assets/generated/materials/wood_raw.webp'};
const chipStyle=(slot:string,id:string,color:string)=>{const src=choiceArt[`${slot}:${id}`];return src?{background:`${color} url(${src}) center/cover`}:{background:color};};

function Apparatus({order,parts,active,phase}:{order:MakerOrder;parts:Record<string,string>;active:boolean;phase:string}){
 const art=(slot:string)=>choiceArt[`${slot}:${parts[slot]}`];
 // S08: 3D 바람개비가 그려지면 그림 바람개비를 숨긴다. WebGL을 못 쓰거나 끊기면 그림이 그대로 나온다.
 const [solid,setSolid]=useState(false);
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
 if(order.screen==='S06'){
  // 2026-11-30 운반대 다시 설계: 받침 위에 물컵을 올려 오른쪽의 방울이에게 옮긴다. 시험하면 장갑 낀 손이 받침을 들어 옮긴다.
  // 물 받침은 퍼져서 들 수 없고(손에서 흘러내림), 컵 A는 바닥으로 물이 새서 물높이가 내려간다. 돋보기는 컵 바닥을 보여 준다.
  // 받침·컵 두 가지 물음은 그림 위에 늘 떠 있다가 시험 뒤 ✓/✗와 한 줄 까닭으로 바뀐다.
  const liquid=parts.tray==='liquid',hole=parts.cup==='hole',carry=parts.tray==='solid',base=liquid?232:202,results=evaluateOrder(order,parts);
  const hand=(x:number,y:number,flip:boolean)=><image className="s06-hand" href="/assets/generated/cards/gloves.webp" x="-23" y="-25" width="46" height="50" transform={`translate(${x} ${y}) scale(${flip?-1:1} 1) rotate(62)`}/>;
  return <>
   <svg className="maker-apparatus" viewBox="0 0 500 260" role="img" aria-label="받침 위의 물컵을 오른쪽의 방울이에게 옮기는 운반대">
    <ellipse cx="250" cy="238" rx="236" ry="17" fill="#557d5a" opacity=".14"/>
    <path d="M160 250 H300" stroke="#7d9b86" strokeWidth="4" strokeDasharray="2 10" strokeLinecap="round"/><path d="M296 243 L310 250 L296 257Z" fill="#7d9b86"/>
    <ellipse cx="270" cy="238" rx="104" ry="11" fill="#fff8dc" fillOpacity=".55" stroke="#c9a85c" strokeWidth="2" strokeDasharray="6 6"/>
    <image className="s06-friend" href="/assets/characters/banguli.webp" x="390" y="120" width="94" height="116"/>
    {phase==='result'&&results.every(r=>r.pass)&&<g className="s06-cheer" fill="#f3c74f" stroke="#b58a25" strokeWidth="1.5">{[[378,142,1],[494,150,.8],[490,196,1.1]].map(([x,y,k])=><path key={x} transform={`translate(${x} ${y}) scale(${k})`} d="M0 -11 Q2 -2 11 0 Q2 2 0 11 Q-2 2 -11 0 Q-2 -2 0 -11Z"/>)}</g>}
    {liquid&&<g className="s06-liquid-base"><path className="s06-puddle" d="M22 232 Q60 218 120 224 Q170 216 226 223 Q262 222 262 233 Q228 246 150 242 Q70 248 22 232Z" fill="#71c6e5" fillOpacity=".85" stroke="#4597bf" strokeWidth="2.5"/>
     <g className="s06-grab-fail">{hand(22,222,false)}{hand(258,222,true)}<circle className="s06-drip" cx="26" cy="214" r="3.5" fill="#4faed8"/><circle className="s06-drip late" cx="252" cy="214" r="3.5" fill="#4faed8"/></g></g>}
    <g className={`s06-load ${carry?'carry':''}`}>
     {!liquid&&<image href="/assets/generated/maker/tray.webp" x="40" y="174" width="200" height="63" preserveAspectRatio="none" opacity={parts.tray?1:.38}/>}
     {carry&&hole&&<ellipse className="s06-spill" cx="140" cy="200" rx="58" ry="5" fill="#5fb9dd"/>}
     {carry&&<>{hand(30,196,false)}{hand(250,196,true)}</>}
     <g transform={`translate(140 ${base})`}>
      {parts.cup&&<path className={`s06-water ${hole?'leak':''}`} d="M-37 -72 Q0 -76 37 -72 V-12 Q0 -2 -37 -12Z" fill="#66bedf" fillOpacity=".9"/>}
      <image href="/assets/generated/lab-glass.webp" x="-46" y="-131" width="92" height="131" opacity={parts.cup?1:.38}/>
      {hole&&<circle className="s06-drip" cx="0" cy="-4" r="3.5" fill="#4faed8"/>}
      {parts.cup&&<g className="s06-lens" aria-hidden="true"><path d="M-30 -10 L-66 -36" stroke="#8aa9a4" strokeWidth="2" strokeDasharray="3 4"/><circle cx="-82" cy="-48" r="27" fill="#fffdf6" stroke="#5f8a86" strokeWidth="4"/><path d="M-101 -29 L-114 -16" stroke="#5f8a86" strokeWidth="7" strokeLinecap="round"/><circle cx="-82" cy="-48" r="17" fill="#d8eef0" stroke="#89b9bd" strokeWidth="3"/><path d="M-92 -56 Q-86 -62 -78 -61" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round"/>{hole&&<circle cx="-80" cy="-46" r="3.4" fill="#33585c"/>}</g>}
     </g>
    </g>
   </svg>
   <ul className="s06-checks" aria-live="polite" aria-label={phase==='result'?'시험 결과':'시험으로 알아볼 것'}>{order.slots.map(s=>{const r=results.find(x=>x.id===s.id)!,done=phase==='result';
    return <li key={s.id} className={done?(r.pass?'pass':'fix'):''}><b aria-hidden="true">{done?(r.pass?'✓':'✗'):phase==='running'?'…':'?'}</b><span>{done?r.feedback:s.ask}</span></li>;})}</ul>
  </>;
 }
 if(order.screen==='S08'){
  // 2026-12-07 다시 그림: 펌프 손잡이를 누를 때마다 공기 점이 관을 따라 밀려 나가고, 관 끝에서 나온 바람이 날개에 닿으면 바람개비가 천천히 돌기 시작해 빨라진다.
  // 막힌 관은 손잡이가 조금만 눌리고 점이 막힌 곳 앞에서 멈춘다. 위쪽을 향한 관 끝은 바람이 위로 빠져나가 날개가 돌지 않는다. 움직임은 maker-mission.css의 s08-*.
  const fan=parts.aim==='fan',away=parts.aim==='away',blocked=parts.tube==='blocked',open=parts.tube==='open',spin=active&&open&&fan;
  const bend='M84 193 H150 Q170 193 170 173',tube=bend+(fan?' V120 Q170 100 190 100 H264':away?' V54':' V128');
  const flow=blocked?bend+' V150':fan?bend+' V120 Q170 100 190 100 H288':away?bend+' V30':bend+' V128';
  const jets=fan?['M292 100 H336','M291 95 L330 82','M291 105 L330 118']:['M170 26 V-8','M166 27 L155 -6','M174 27 L185 -6'];
  const pump=<image href="/assets/generated/air-pump.webp" x="22" y="42" width="70" height="180"/>;
  return <><Suspense fallback={null}><Pinwheel3D spinning={spin} onReady={()=>setSolid(true)} onLost={()=>setSolid(false)}/></Suspense><svg className="maker-apparatus s08-rig" data-flow={active?(blocked?'blocked':'open'):undefined} viewBox="0 0 500 260" role="img" aria-label="펌프에서 연결관을 거쳐 바람개비로 이어지는 장치">
   <defs><clipPath id="s08-rod"><rect x="0" y="0" width="120" height="91.5"/></clipPath><clipPath id="s08-body"><rect x="0" y="91" width="120" height="140"/></clipPath></defs>
   <ellipse cx="251" cy="228" rx="186" ry="15" fill="#557d5a" opacity=".16"/>
   <g opacity={parts.tube?1:.5}>
    <path d={tube} fill="none" stroke="#3f6164" strokeWidth="27" strokeLinejoin="round"/>
    <path d={tube} fill="none" stroke={color('tube')} strokeWidth="19" strokeLinejoin="round"/>
    <path d={tube} fill="none" stroke="#fff" strokeWidth="9" strokeLinejoin="round" opacity=".28"/>
    <path d={tube} fill="none" stroke="#fff" strokeWidth="3" strokeLinejoin="round" opacity=".5"/>
    {blocked&&<rect x="158" y="132" width="24" height="16" rx="4" fill="#7a493c" stroke="#4f2e25" strokeWidth="2"/>}
    {(fan||away)&&<path transform={fan?'translate(262 100)':'translate(170 56) rotate(-90)'} d="M0 -13 L20 -8 L27 -4 V4 L20 8 L0 13Z" fill="#d7b25c" stroke="#7a6230" strokeWidth="2.5" strokeLinejoin="round"/>}
   </g>
   {/* 손잡이와 막대만 위아래로 움직이고 몸통은 그대로다(같은 그림을 둘로 잘라 쓴다). */}
   <g clipPath="url(#s08-rod)"><g className="s08-handle">{pump}</g></g><g clipPath="url(#s08-body)">{pump}</g>
   <rect x="78" y="183" width="11" height="20" rx="3" fill="#6f8f93" stroke="#3f6164" strokeWidth="2"/>
   {active&&<path className="s08-air" d={flow} fill="none" stroke="#fff" strokeWidth="6.5" strokeLinecap="round" strokeDasharray="0.1 15.9"/>}
   {!solid&&<><ellipse cx="370" cy="228" rx="30" ry="7" fill="#4e726d"/>
   <path d="M370 112 V226" stroke="#3f6164" strokeWidth="11" strokeLinecap="round"/><path d="M370 112 V226" stroke="#6f9a93" strokeWidth="7" strokeLinecap="round"/><path d="M368 114 V224" stroke="#fff" strokeWidth="2" opacity=".35"/>
   <circle cx="374" cy="107" r="64" fill="#2f4a45" opacity=".1"/>
   <g className={spin?'s08-spin':''} style={{transformOrigin:'370px 100px'}}>
    <image href="/assets/generated/maker/pinwheel.webp" x="296" y="26" width="148" height="148"/>
   </g></>}
   {active&&open&&(fan||away)&&<g className="s08-jet" fill="none" strokeLinecap="round">{jets.map(d=><path key={d} d={d} stroke="#4f8f98" strokeWidth="6" opacity=".3"/>)}{jets.map(d=><path key={'w'+d} className="s08-streak" d={d} stroke="#fff" strokeWidth="3.5" strokeDasharray="8 6"/>)}</g>}
   {spin&&<path className="s08-whirl" d="M417 49 Q437 63 441 81 M416 151 Q434 142 440 128 M323 151 Q305 138 299 119" fill="none" stroke="#678c83" strokeWidth="4" strokeLinecap="round"/>}
  </svg></>;
 }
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
