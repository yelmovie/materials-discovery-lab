// S06 주문 제작(2026-12-09): 헷갈리는 물질 셋(젤리·꿀·스펀지)을 네모 그릇에 옮겨 본 뒤, 하나뿐인 컵을 꼭 필요한 것에 쓴다.
// 판정·저장은 다른 주문 제작과 같은 makerOrders/evaluateOrder/deliver를 쓴다(부품 값: flat=받침 위, cup=컵 속).
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {makerOrders,evaluateOrder} from '../domain/maker';
import {canCompleteInvestigation} from '../domain/model';
import {useGame} from '../state/GameContext';
import {playSound} from '../services/audio';
import {Modal} from './Modal';
import './maker-mission.css';
import './carry-mission.css';

type Guide=(text:string,focus?:string)=>void;
const order=makerOrders.find(o=>o.screen==='S06')!,ids=order.slots.map(s=>s.id);
const label=(id:string)=>order.slots.find(s=>s.id===id)!.label;
const Stuff=({id,cls=''}:{id:string;cls?:string})=><span className={`stuff ${id} ${cls}`} aria-hidden="true"/>;
const Bowl=({id}:{id:string})=><span className="carry-bowl round mini"><Stuff id={id}/></span>;

export function CarryMission({onGuide}:{onGuide?:Guide}){
 const {save,dispatch}=useGame(),old=save.deliveries?.S06,draft=old?.parts??save.makerDrafts?.S06,still=save.settings.reducedMotion;
 // 실은 기록이 있으면(다시 들어온 경우) 옮겨 보기는 이미 한 것으로 본다.
 const [parts,setParts]=useState<Record<string,string>>(draft??{}),[tested,setTested]=useState<string[]>(draft?ids:[]),[moving,setMoving]=useState<string|null>(null);
 const [step,setStep]=useState<'test'|'load'>(draft?'load':'test'),[phase,setPhase]=useState<'build'|'running'|'result'>(old?'result':'build');
 const [attempts,setAttempts]=useState(old?.attempts??0),[delivered,setDelivered]=useState(!!old);
 const [selected,setSelected]=useState<string|null>(null),[drag,setDrag]=useState<{id:string;x:number;y:number}|null>(null),[detail,setDetail]=useState(false);
 const grabbed=useRef<{id:string;x:number;y:number;moved:boolean}|null>(null),suppressClick=useRef(false),timer=useRef(0);
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 const results=evaluateOrder(order,parts),pass=results.every(r=>r.pass),ready=ids.every(id=>parts[id]),running=phase==='running',busy=running||!!moving;
 const canDeliver=canCompleteInvestigation(save,'S06'),allTested=tested.length===ids.length,nextTest=ids.find(id=>!tested.includes(id));
 const done=phase==='result',spilled=results.find(r=>r.id==='honey'&&!r.pass)??results.find(r=>!r.pass);

 function test(id:string){if(busy||step!=='test')return;setMoving(id);playSound('pour');
  timer.current=window.setTimeout(()=>{setMoving(null);setTested(t=>t.includes(id)?t:[...t,id]);playSound('record');},still?300:1700);}
 function place(id:string,zone:string){if(busy)return;setSelected(null);if(parts[id]===zone)return;
  // 컵은 하나뿐: 다른 것을 담으면 먼저 담긴 것은 선반으로 돌아간다.
  const next=Object.fromEntries(Object.entries({...parts,[id]:zone}).filter(([k,v])=>k===id||zone!=='cup'||v!=='cup'));
  setParts(next);setPhase('build');setDelivered(false);playSound('drop');dispatch({type:'makerDraft',screen:'S06',parts:next});}
 function takeBack(id:string){if(busy||!parts[id])return;const next={...parts};delete next[id];setParts(next);setPhase('build');setDelivered(false);setSelected(null);playSound('select');}
 function run(){if(!ready||busy)return;setSelected(null);setAttempts(n=>n+1);setPhase('running');playSound('experiment');
  timer.current=window.setTimeout(()=>{setPhase('result');playSound(pass?'success':'retry');},still?450:2600);}
 function deliver(){if(delivered||!canDeliver||!done||!pass)return;dispatch({type:'deliver',screen:'S06',parts,attempts});setDelivered(true);playSound('deliver');}

 // 손가락·마우스 끌기(터치 공통 pointer). 끌지 않고 누르면 click으로 같은 일을 한다.
 const click=(fn:()=>void)=>(e:React.MouseEvent)=>{e.stopPropagation();if(suppressClick.current){suppressClick.current=false;return;}fn();};
 const dragProps=(id:string)=>({
  onPointerDown:(e:React.PointerEvent<HTMLElement>)=>{if(busy||e.button!==0)return;suppressClick.current=false;e.currentTarget.setPointerCapture(e.pointerId);grabbed.current={id,x:e.clientX,y:e.clientY,moved:false};},
  onPointerMove:(e:React.PointerEvent)=>{const g=grabbed.current;if(!g||!g.moved&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<8)return;g.moved=true;setDrag({id:g.id,x:e.clientX,y:e.clientY});},
  onPointerUp:(e:React.PointerEvent)=>{const g=grabbed.current;grabbed.current=null;if(!g?.moved)return;setDrag(null);suppressClick.current=true;
   const zone=(document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-zone]') as HTMLElement|null)?.dataset.zone;
   if(step==='test'){if(zone==='dish')test(g.id);}else if(zone==='flat'||zone==='cup')place(g.id,zone);else if(zone==='shelf')takeBack(g.id);},
  onPointerCancel:()=>{grabbed.current=null;setDrag(null);}
 });

 const guide:{text:string;focus?:string}=step==='test'
  ?(moving?{text:`${label(moving)} 모양이 어떻게 되는지 봐.`}:nextTest?{text:`${label(nextTest)} 그릇을 눌러 네모 그릇에 옮겨 봐.`,focus:label(nextTest)}:{text:'셋 다 옮겨 봤어. 「운반대에 싣기」를 눌러.',focus:'운반대에 싣기'})
  :running?{text:order.watch}
  :selected?{text:`${label(selected)} 놓을 자리를 눌러.`}
  :done&&pass?(delivered?{text:`${order.name}의 부탁을 해결했어! 이 발견을 새 의뢰에도 써 봐.`,focus:'새 의뢰'}:!canDeliver?{text:`${order.success} 탐구 기록을 먼저 완성해 줘.`}:{text:`${order.success} 「${order.name}에게 전달하기」를 눌러.`,focus:`${order.name}에게 전달하기`})
  :done?{text:'흘러내린 것을 컵에 담아 봐.',focus:'컵'}
  :ready?{text:`다 실었어. 「${order.trial}」을 눌러 봐.`,focus:order.trial}
  :{text:'받침 위나 컵 속으로 끌어다 놓아 봐. 컵은 하나뿐이야!',focus:'컵은 하나뿐'};
 useEffect(()=>{onGuide?.(guide.text,guide.focus);},[guide.text,guide.focus,onGuide]);

 const loaded=(id:string)=><button key={id} className={`carry-item placed ${done&&!results.find(r=>r.id===id)!.pass?'needs-fix':''}`} disabled={busy} aria-label={`${label(id)} 빼기`} {...dragProps(id)} onClick={click(()=>takeBack(id))}><Stuff id={id}/></button>;
 const put=(zone:string,name:string)=>selected&&!busy&&<button className="carry-put" data-next-action onClick={click(()=>place(selected,zone))}>{name}에 놓기</button>;
 return <section className={`carry-mission ${still?'no-motion':''}`} aria-label="주문 제작 작업대">
  <header className="maker-order">
   <img src={`/assets/characters/${order.npc}.webp`} alt=""/>
   <div className="maker-order-text"><h2>{order.title}{delivered&&<span className="maker-delivered-mark"> · 전달 ✓</span>}</h2><p className="maker-request">“{delivered?order.thanks:order.request}”</p></div>
   <button className="maker-condition-button" onClick={()=>setDetail(true)}>시험 조건</button>
  </header>
  <div className="carry-body">
   {step==='test'?<div className="carry-scene carry-stations" aria-label="둥근 그릇에서 네모 그릇으로 옮겨 보기">{order.slots.map(s=>{const seen=tested.includes(s.id),on=moving===s.id;
    return <button key={s.id} className={`carry-station ${seen?'seen':''} ${on?'moving':''}`} disabled={busy&&!on} data-next-action={!busy&&nextTest===s.id||undefined} aria-label={`${s.label} 네모 그릇에 옮겨 보기${seen?': '+s.ask:''}`} {...dragProps(s.id)} onClick={click(()=>test(s.id))}>
     <span className="carry-pair"><span className="carry-bowl round">{!seen&&!on&&<Stuff id={s.id}/>}</span><span className="carry-arrow" aria-hidden="true">→</span><span className="carry-bowl square" data-zone="dish">{(seen||on)&&<Stuff id={s.id} cls={on?'arriving':''}/>}</span></span>
     <b>{s.label}</b><small>{seen?s.ask:on?'옮기는 중…':'옮겨 보기'}</small>
    </button>;})}</div>
   :<div className={`carry-scene carry-deck ${running?'is-running':''} ${done?(pass?'trial-pass':'trial-fail'):''}`}>
    <div className="carry-shelf" data-zone="shelf" aria-label="실을 것">{ids.filter(id=>!parts[id]).map(id=><button key={id} className="carry-item" aria-pressed={selected===id} disabled={busy} {...dragProps(id)} onClick={click(()=>setSelected(s=>s===id?null:id))}><Bowl id={id}/><b>{label(id)}</b></button>)}</div>
    <div className="carry-load">
     <div className="carry-on">
      <div className="carry-flat" data-zone="flat" onClick={()=>selected&&place(selected,'flat')}>{ids.filter(id=>parts[id]==='flat').map(loaded)}{put('flat','받침 위')}</div>
      <div className="carry-cup" data-zone="cup" onClick={()=>selected&&place(selected,'cup')}><img src="/assets/generated/lab-glass.webp" alt="" draggable={false}/><span className="carry-cup-inside">{ids.filter(id=>parts[id]==='cup').map(loaded)}</span>{put('cup','컵 속')}</div>
     </div>
     <img className="carry-tray" src="/assets/generated/maker/tray.webp" alt="" draggable={false}/>
     {(running||done&&pass)&&<><img className="carry-hand" src="/assets/generated/cards/gloves.webp" alt=""/><img className="carry-hand right" src="/assets/generated/cards/gloves.webp" alt=""/></>}
    </div>
    <img className="carry-friend" src="/assets/characters/banguli.webp" alt="" draggable={false}/>
    {done&&<p className={`carry-result ${pass?'pass':'fix'}`} role="status"><b aria-hidden="true">{pass?'✓':'✗'}</b>{pass?order.success:spilled!.feedback}</p>}
   </div>}
   <div className="carry-actions">{step==='test'
    ?<button className="primary" disabled={!allTested||busy} data-next-action={allTested&&!busy||undefined} onClick={()=>setStep('load')}>{allTested?'운반대에 싣기 →':`옮겨 보기 ${tested.length}/${ids.length}`}</button>
    :<>{done&&pass?<button className="primary maker-deliver" disabled={delivered||!canDeliver} data-next-action={!delivered&&canDeliver||undefined} onClick={deliver}>{delivered?`${order.name}에게 전달했어 ✓`:!canDeliver?'먼저 탐구 기록을 완성해 줘':`${order.name}에게 전달하기 →`}</button>
     :<button className="primary" disabled={!ready||busy} data-next-action={ready&&phase==='build'&&!selected||undefined} onClick={run}>{running?'시험 중…':order.trial}</button>}
     <button className="secondary" disabled={busy} onClick={()=>{setStep('test');setSelected(null);}}>다시 옮겨 보기</button></>}</div>
  </div>
  {drag&&createPortal(<div className="carry-ghost" style={{left:drag.x,top:drag.y}} aria-hidden="true"><Bowl id={drag.id}/></div>,document.body)}
  {detail&&<Modal title="의뢰와 시험 조건" className="maker-detail-dialog" onClose={()=>setDetail(false)}><h2>의뢰와 시험 조건</h2><p>{order.request}</p><p>{order.note}</p><button className="primary full" onClick={()=>setDetail(false)}>작업대로 돌아가기</button></Modal>}
 </section>;
}
