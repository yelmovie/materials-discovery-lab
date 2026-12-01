import {useEffect,useLayoutEffect,useRef,useState,type CSSProperties} from 'react';
import {playSound} from '../services/audio';

// 2026-11-30 S05-a 「구슬을 옮겨도」: 문제 전에 쇠구슬을 컵에서 넓은 그릇으로 직접 옮겨 본다.
// 끌기(포인터), 구슬 → 그릇 차례로 누르기, 키보드(Enter → Tab → Enter) 모두 된다. 옮기기 전 자리는 점선 윤곽으로 남는다(SolidLab과 같은 방식).
const glass=`${import.meta.env.BASE_URL}assets/generated/lab-glass.webp`;
function Ball(){
 return <svg viewBox="0 0 60 60" aria-hidden="true"><defs><radialGradient id="marble-steel" cx=".36" cy=".32" r=".75"><stop offset="0" stopColor="#ffffff"/><stop offset=".22" stopColor="#dfe6ec"/><stop offset=".62" stopColor="#8d9aa6"/><stop offset="1" stopColor="#4c5864"/></radialGradient></defs>
  <circle cx="30" cy="30" r="27" fill="url(#marble-steel)" stroke="#3f4a55" strokeWidth="2.4"/>
  <g className="marble-spin"><path d="M16 38c6 7 18 9 27 3" stroke="#ffffff8c" strokeWidth="3" strokeLinecap="round" fill="none"/></g>
  <ellipse cx="22" cy="19" rx="7" ry="4.5" fill="#fff" opacity=".85" transform="rotate(-30 22 19)"/>
 </svg>;
}
export function MarbleLab({reduced,onDone}:{reduced:boolean;onDone:()=>void}){
 const [moved,setMoved]=useState(false),[settled,setSettled]=useState(false),[picked,setPicked]=useState(false),[drag,setDrag]=useState<{x:number;y:number}|null>(null);
 const scene=useRef<HTMLDivElement>(null),ball=useRef<HTMLButtonElement>(null),bowl=useRef<HTMLButtonElement>(null);
 const start=useRef<{x:number;y:number}|null>(null),dragged=useRef(false),from=useRef<DOMRect|null>(null),timers=useRef<ReturnType<typeof setTimeout>[]>([]);
 const clear=()=>{timers.current.forEach(clearTimeout);timers.current=[];};
 useEffect(()=>clear,[]);
 function locate(e:React.PointerEvent){const b=scene.current!.getBoundingClientRect();return {x:Math.max(4,Math.min(96,(e.clientX-b.left)/b.width*100)),y:Math.max(4,Math.min(92,(e.clientY-b.top)/b.height*100))};}
 function drop(){
  if(moved)return;from.current=ball.current?.getBoundingClientRect()??null;setMoved(true);setPicked(false);setDrag(null);
  timers.current.push(setTimeout(()=>playSound('clink'),reduced?0:430),setTimeout(()=>{setSettled(true);onDone();},reduced?350:1300));
 }
 function reset(){clear();from.current=null;dragged.current=false;setMoved(false);setSettled(false);setPicked(false);}
 // FLIP: 놓은 자리(또는 컵)에서 그릇 바닥까지 날아올라 떨어진 뒤 또르르 굴러 자리 잡는다.
 useLayoutEffect(()=>{const el=ball.current,prev=from.current;if(!moved||!el||!prev||reduced)return;from.current=null;
  const now=el.getBoundingClientRect(),dx=prev.left-now.left,dy=prev.top-now.top,size=now.width,above=dy<-size;
  el.style.setProperty('--from-x',`${dx}px`);el.style.setProperty('--from-y',`${dy}px`);
  el.style.setProperty('--mid-x',`${dx*(above?.15:.45)}px`);el.style.setProperty('--mid-y',`${above?dy*.25:Math.min(dy,0)-size*1.4}px`);
  el.classList.remove('is-rolling');void el.offsetWidth;el.classList.add('is-rolling');
 },[moved,reduced]);
 const pos:CSSProperties|undefined=drag?{left:`${drag.x}%`,top:`${drag.y}%`}:undefined;
 const target=!moved&&(picked||!!drag);
 return <div className={`challenge-hero marble-lab ${moved?'is-moved':''} ${settled?'is-settled':''}`}>
  <p className="lab-instruction">{settled?'점선과 구슬을 비교해 봐요.':'쇠구슬을 넓은 그릇으로 옮겨 봐요.'}</p>
  <div className="marble-scene" ref={scene}>
   <div className="marble-vessel marble-cup" aria-hidden="true"><img src={glass} alt="" draggable={false}/><span className="marble-label">처음 컵</span></div>
   {moved&&<span className="marble-ghost" aria-hidden="true"/>}
   <button ref={ball} className={`marble-ball-btn ${moved?'in-bowl':'in-cup'} ${drag?'is-dragging':''} ${picked?'is-picked':''}`} style={pos} disabled={moved}
    aria-label={moved?'넓은 그릇에 들어간 쇠구슬':'쇠구슬: 끌어서 넓은 그릇에 넣기. 누른 뒤 그릇을 눌러도 돼요'} aria-pressed={moved?undefined:picked}
    onPointerDown={e=>{if(e.button!==0||moved)return;e.currentTarget.setPointerCapture(e.pointerId);start.current={x:e.clientX,y:e.clientY};dragged.current=false;}}
    onPointerMove={e=>{const s=start.current;if(!s)return;if(!dragged.current&&Math.hypot(e.clientX-s.x,e.clientY-s.y)<8)return;dragged.current=true;setPicked(false);setDrag(locate(e));}}
    onPointerUp={e=>{if(!start.current)return;start.current=null;if(!dragged.current)return;const b=bowl.current!.getBoundingClientRect(),pad=24;
     if(e.clientX>b.left-pad&&e.clientX<b.right+pad&&e.clientY>b.top-pad*3&&e.clientY<b.bottom+pad)drop();else setDrag(null);}}
    onPointerCancel={()=>{start.current=null;setDrag(null);}}
    onClick={()=>{if(dragged.current){dragged.current=false;return;}if(!moved){setPicked(p=>!p);playSound('select');}}}><span className="marble-ball"><Ball/></span></button>
   <button ref={bowl} className={`marble-vessel marble-bowl ${target?'is-target':''}`} disabled={moved} aria-label="넓은 그릇에 쇠구슬 넣기" onClick={drop}><img src={glass} alt="" draggable={false}/><span className="marble-label">넓은 그릇</span></button>
  </div>
  <div className="lab-metric" aria-live="polite">{settled?<><span className="marble-compare" aria-hidden="true"><i className="ghost"/>옮기기 전<i className="solid"/>옮긴 뒤</span><button className="secondary marble-reset" onClick={reset}>다시 옮겨 보기</button></>:<span>{picked?'이제 넓은 그릇을 눌러요.':'구슬을 끌거나, 구슬과 그릇을 차례로 눌러요.'}</span>}</div>
 </div>;
}
