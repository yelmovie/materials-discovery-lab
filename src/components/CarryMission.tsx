// S06 주문 제작(2026-12-11): 헷갈리는 물질 셋(젤리·꿀·스펀지)을 한 가지씩 둥근 그릇 → 네모 그릇으로 옮겨 보고,
// 관찰(모양이 그대로인가) → 판단(고체인가 액체인가)으로 알아낸다. 틀려도 감점 없이 다시 보고 다시 고른다.
// 맞게 판단한 재료만 기록하므로 저장 값은 늘 정답(solid/liquid)이고, 저장·전달은 다른 주문 제작과 같은 makerDraft/deliver를 쓴다.
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {makerOrders} from '../domain/maker';
import {canCompleteInvestigation} from '../domain/model';
import {useGame} from '../state/GameContext';
import {playSound} from '../services/audio';
import {Modal} from './Modal';
import './maker-mission.css';
import './carry-mission.css';

type Guide=(text:string,focus?:string)=>void;
type Stage='move'|'moving'|'observe'|'judge'|'done';
const order=makerOrders.find(o=>o.screen==='S06')!,ids=order.slots.map(s=>s.id);
const slot=(id:string)=>order.slots.find(s=>s.id===id)!;
const josa=(w:string,a:string,b:string)=>w+((w.charCodeAt(w.length-1)-0xac00)%28?a:b);
const art=(name:string)=>`/assets/generated/carry/${name}.webp`;
const SHAPES=[['same','모양이 그대로예요'],['changed','그릇 모양대로 바뀌었어요']] as const;
// 눌러 보기: 말랑하거나 눌리는 것과 「그릇 모양대로 바뀌는 것」은 다르다는 것을 직접 본다. 꿀은 누를 수 없어 없다.
const PRESS:Record<string,string>={jelly:'눌렀다 놓으니 탱글 하고 원래 모양으로 돌아왔어요.',sponge:'눌렀다 놓으니 원래 모양으로 돌아왔어요.'};
const ART=['bowl-round','bowl-square','jelly','sponge','honey-round','honey-square','honey-stream'];

/** 유리 그릇 하나. 꿀은 그릇에 담긴 그림을 아래부터 드러내고, 젤리·스펀지는 같은 크기 그대로 그릇 안에 놓는다. */
function Dish({shape,id,full,cls=''}:{shape:'round'|'square';id:string;full:boolean;cls?:string}){
 return <span className={`carry-bowl ${shape} ${cls}`} data-zone={shape==='square'?'dish':undefined}>
  <img className="carry-glass" src={art('bowl-'+shape)} alt="" draggable={false}/>
  {id==='honey'?<img className={`carry-honey ${full?'in':''}`} src={art('honey-'+shape)} alt="" draggable={false}/>
   :full&&<><img className={`stuff ${id}`} src={art(id)} alt="" draggable={false}/><img className="carry-glass front" src={art('bowl-'+shape)} alt="" draggable={false}/></>}
 </span>;
}
const Thumb=({id}:{id:string})=><img className="carry-thumb" src={art(id==='honey'?'honey-round':id)} alt="" draggable={false}/>;

export function CarryMission({onGuide}:{onGuide?:Guide}){
 const {save,dispatch}=useGame(),old=save.deliveries?.S06,draft=old?.parts??save.makerDrafts?.S06,still=save.settings.reducedMotion;
 const [solved,setSolved]=useState<string[]>(()=>ids.filter(id=>draft?.[id]===slot(id).accept[0]));
 // current가 null이면 셋을 다 알아낸 뒤의 「한눈에 정리」 화면이다.
 const [current,setCurrent]=useState<string|null>(()=>ids.find(id=>draft?.[id]!==slot(id).accept[0])??null);
 const [stage,setStage]=useState<Stage>('move'),[wrong,setWrong]=useState<string|null>(null),[misses,setMisses]=useState(0);
 const [pressed,setPressed]=useState(false),[pressNote,setPressNote]=useState(false),[delivered,setDelivered]=useState(!!old),[detail,setDetail]=useState(false);
 const [drag,setDrag]=useState<{x:number;y:number}|null>(null);
 const grabbed=useRef<{x:number;y:number;moved:boolean}|null>(null),suppressClick=useRef(false),timer=useRef(0),pressTimer=useRef(0),resume=useRef<Stage>('observe');
 useEffect(()=>()=>{clearTimeout(timer.current);clearTimeout(pressTimer.current);},[]);
 // 옮기는 순간에야 처음 쓰이는 그림(꿀 줄기 등)이 늦게 뜨지 않게 미리 받아 둔다.
 useEffect(()=>{for(const name of ART)new Image().src=art(name);},[]);
 const s=current?slot(current):null,busy=stage==='moving',moved=stage!=='move',allDone=solved.length===ids.length;
 const canDeliver=canCompleteInvestigation(save,'S06'),nextId=ids.find(id=>id!==current&&!solved.includes(id));

 // 꿀은 천천히 흐르는 것이 보이도록 더 오래 옮긴다.
 function move(){if(!current||busy||stage==='done')return;resume.current=stage==='move'?'observe':stage;setStage('moving');setPressNote(false);playSound('pour');
  timer.current=window.setTimeout(()=>{setStage(resume.current);playSound('drop');},still?300:current==='honey'?3000:1900);}
 function press(){if(!current||!PRESS[current]||!moved||busy||pressed)return;setPressed(true);setPressNote(true);playSound('select');pressTimer.current=window.setTimeout(()=>setPressed(false),still?200:1100);}
 function answer(choice:string){
  if(!s||busy)return;
  if(stage==='observe'){if(choice===s.shape){setWrong(null);setStage('judge');playSound('select');}else{setWrong(choice);setMisses(n=>n+1);playSound('retry');}}
  else if(stage==='judge'){
   if(!s.accept.includes(choice)){setWrong(choice);setMisses(n=>n+1);playSound('retry');return;}
   const next=solved.includes(s.id)?solved:[...solved,s.id];
   setWrong(null);setPressNote(false);setSolved(next);setStage('done');playSound('record');
   dispatch({type:'makerDraft',screen:'S06',parts:Object.fromEntries(next.map(id=>[id,slot(id).accept[0]]))});
  }
 }
 function next(){setCurrent(nextId??null);setStage('move');setWrong(null);setPressNote(false);playSound(nextId?'select':'success');}
 function again(){setSolved([]);setCurrent(ids[0]);setStage('move');setWrong(null);setPressNote(false);}
 function deliver(){if(delivered||!canDeliver||!allDone||current)return;dispatch({type:'deliver',screen:'S06',parts:Object.fromEntries(ids.map(id=>[id,slot(id).accept[0]])),attempts:misses+1});setDelivered(true);playSound('deliver');}

 // 둥근 그릇을 네모 그릇으로 끌어다 놓아도, 그냥 눌러도 옮긴다(터치 공통 pointer).
 const dragProps={
  onPointerDown:(e:React.PointerEvent<HTMLElement>)=>{if(stage!=='move'||e.button!==0)return;suppressClick.current=false;e.currentTarget.setPointerCapture(e.pointerId);grabbed.current={x:e.clientX,y:e.clientY,moved:false};},
  onPointerMove:(e:React.PointerEvent)=>{const g=grabbed.current;if(!g||!g.moved&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<8)return;g.moved=true;setDrag({x:e.clientX,y:e.clientY});},
  onPointerUp:(e:React.PointerEvent)=>{const g=grabbed.current;grabbed.current=null;if(!g?.moved)return;setDrag(null);suppressClick.current=true;
   if((document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-zone]') as HTMLElement|null)?.dataset.zone==='dish')move();},
  onPointerCancel:()=>{grabbed.current=null;setDrag(null);},
  onClick:()=>{if(suppressClick.current){suppressClick.current=false;return;}if(stage==='move')move();}
 };

 const nextLabel=nextId?`다음: ${slot(nextId).label} →`:'한눈에 정리 →';
 const guide:{text:string;focus?:string}=!s
  ?(delivered?{text:`${order.name}의 부탁을 해결했어요! 이 발견을 새 의뢰에도 써 봐요.`,focus:'새 의뢰'}:!canDeliver?{text:'셋 다 알아냈어요. 탐구 기록을 먼저 완성해 주세요.'}:{text:`셋 다 알아냈어요. 「${order.name}에게 전달하기」를 눌러요.`,focus:`${order.name}에게 전달하기`})
  :stage==='move'?{text:`${s.label} 그릇을 눌러 네모 그릇에 옮겨 봐요.`,focus:s.label}
  :busy?{text:`${s.label} 모양이 어떻게 되는지 봐요.`}
  :stage==='observe'?(wrong?{text:'「다시 옮겨 보기」로 한 번 더 봐요.',focus:'다시 옮겨 보기'}:{text:'옮기기 전과 옮긴 뒤의 모양을 비교해 골라요.'})
  :stage==='judge'?{text:'그릇이 바뀌었을 때 모양이 어떻게 됐는지 떠올려요.'}
  :{text:`「${josa(nextLabel.replace(' →',''),'」을','」를')} 눌러요.`,focus:nextLabel.replace(' →','')};
 useEffect(()=>{onGuide?.(guide.text,guide.focus);},[guide.text,guide.focus,onGuide]);

 const choices=(step:'observe'|'judge',list:readonly (readonly [string,string])[])=><div className="carry-choices">{list.map(([id,text])=><button key={id} className={`carry-choice ${wrong===id?'wrong':''}`} data-answer={id} disabled={busy} aria-pressed={wrong===id} onClick={()=>answer(id)}>{text}</button>)}</div>;
 return <section className={`carry-mission ${still?'no-motion':''}`} aria-label="주문 제작 작업대">
  <header className="maker-order">
   <img src={`/assets/characters/${order.npc}.webp`} alt=""/>
   <div className="maker-order-text"><h2>{order.title}{delivered&&<span className="maker-delivered-mark"> · 전달 ✓</span>}</h2><p className="maker-request">“{delivered?order.thanks:order.request}”</p></div>
   <button className="maker-condition-button" onClick={()=>setDetail(true)}>고체·액체 기준</button>
  </header>
  <div className="carry-body">
   <div className={`carry-scene ${s?'':'summing'}`}>
    <ol className="carry-steps" aria-label="알아볼 재료">{order.slots.map(x=>{const ok=solved.includes(x.id),on=x.id===current;
     return <li key={x.id} className={ok?'solved':on?'current':''} aria-current={on?'step':undefined}><Thumb id={x.id}/><b>{x.label}</b><small>{ok?x.ask+' ✓':on?'알아보는 중':'기다리는 중'}</small></li>;})}</ol>
    {s?<div className="carry-lab">
     <button className={`carry-station ${busy?'moving':moved?'seen':''} ${pressed?'pressed':''}`} data-stuff={s.id} disabled={stage!=='move'} data-next-action={stage==='move'||undefined} aria-label={`${josa(s.label,'을','를')} 네모 그릇에 옮겨 보기`} {...dragProps}>
      <span className="carry-pair"><Dish shape="round" id={s.id} full={!moved}/><span className="carry-arrow" aria-hidden="true">→</span><Dish shape="square" id={s.id} full={moved} cls={busy?'arriving':''}/>
       {s.id==='honey'&&busy&&<img className="carry-stream" src={art('honey-stream')} alt=""/>}</span>
      <b>{s.label}</b><small>{busy?'옮기는 중…':!moved?'옮겨 보기':pressNote&&PRESS[s.id]?PRESS[s.id]:stage==='observe'?'네모 그릇으로 옮겼어요':SHAPES.find(x=>x[0]===s.shape)![1]+' ✓'}</small>
     </button>
     <div className="carry-ask" data-step={stage} role="group" aria-live="polite">
      {stage==='move'||busy?<><h3>{josa(s.label,'은','는')} 고체일까요, 액체일까요?</h3><p>{busy?'모양이 어떻게 되는지 잘 봐요.':`먼저 ${josa(s.label,'을','를')} 둥근 그릇에서 네모 그릇으로 옮겨 봐요.`}</p></>
      :stage==='observe'?<><h3>옮겼더니 모양이 어떻게 됐나요?</h3>{choices('observe',SHAPES)}{wrong&&<p className="carry-fix" role="status">{s.look}</p>}</>
      :stage==='judge'?<><p className="carry-evidence"><b aria-hidden="true">✓</b>{SHAPES.find(x=>x[0]===s.shape)![1]}</p><h3>그래서 {josa(s.label,'은','는')}?</h3>{choices('judge',s.choices.map(c=>[c.id,c.label] as const))}{wrong&&<p className="carry-fix" role="status">{s.failure}</p>}</>
      :<><p className="carry-evidence"><b aria-hidden="true">✓</b>{s.choices.find(c=>s.accept.includes(c.id))!.label}</p><p className="carry-summary" role="status">{s.observed}</p></>}
     </div>
    </div>
    :<div className="carry-final" role="status">
     <div className="carry-kind solid"><h3>고체</h3><p>담는 그릇이 바뀌어도 모양과 크기가 그대로예요.</p><div>{order.slots.filter(x=>x.accept[0]==='solid').map(x=><span key={x.id}><Thumb id={x.id}/><b>{x.label}</b></span>)}</div></div>
     <div className="carry-kind liquid"><h3>액체</h3><p>담는 그릇에 따라 모양이 바뀌고 양은 그대로예요.</p><div>{order.slots.filter(x=>x.accept[0]==='liquid').map(x=><span key={x.id}><Thumb id={x.id}/><b>{x.label}</b></span>)}</div></div>
     <p className="carry-tip">말랑하거나 눌려도 모양이 그대로이면 고체, 천천히 흘러도 그릇 모양대로 바뀌면 액체예요.</p>
    </div>}
   </div>
   <div className="carry-actions">{!s
    ?<><button className="secondary" onClick={again}>다시 해 보기</button><button className="primary maker-deliver" disabled={delivered||!canDeliver} data-next-action={!delivered&&canDeliver||undefined} onClick={deliver}>{delivered?`${order.name}에게 전달했어 ✓`:!canDeliver?'먼저 탐구 기록을 완성해 줘':`${order.name}에게 전달하기 →`}</button></>
    :<>{PRESS[s.id]&&moved&&<button className="secondary carry-press" disabled={busy||pressed} onClick={press}>눌러 보기</button>}
     {(stage==='observe'||stage==='judge')&&<button className="secondary carry-replay" data-next-action={!!wrong&&stage==='observe'||undefined} onClick={move}>다시 옮겨 보기</button>}
     {stage==='done'?<button className="primary carry-next" data-next-action onClick={next}>{nextLabel}</button>:<button className="primary" disabled>알아낸 재료 {solved.length}/{ids.length}</button>}</>}</div>
  </div>
  {drag&&s&&createPortal(<div className="carry-ghost" style={{left:drag.x,top:drag.y}} aria-hidden="true"><Thumb id={s.id}/></div>,document.body)}
  {detail&&<Modal title="고체와 액체를 가르는 기준" className="maker-detail-dialog" onClose={()=>setDetail(false)}><h2>고체와 액체를 가르는 기준</h2><p>{order.request}</p><p>{order.note}</p><button className="primary full" onClick={()=>setDetail(false)}>작업대로 돌아가기</button></Modal>}
 </section>;
}
