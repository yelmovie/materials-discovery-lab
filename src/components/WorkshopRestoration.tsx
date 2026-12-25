import {useState,useRef,useEffect} from 'react';
import {createPortal} from 'react-dom';
import {useGame} from '../state/GameContext';
import {stages,restored} from '../domain/model';
import {playSound} from '../services/audio';
import {Icon} from './Icon';
// 전시대: 가운데 그 공방 그림, 양옆에 천을 걷으면 찰칵 끼워지는 톱니 두 개(2026-12-25 글자 기호 ⚙●⚙를 그림으로).
const GEAR='/assets/generated/workshops/gear.webp';
import './workshop-restoration.css';
export function WorkshopRestoration(){
 const launch=useRef<HTMLButtonElement>(null);
 // The opener lives in the top-left menu row (after Home and Back), so it follows that row's size on every screen.
 const [slot,setSlot]=useState<Element|null>(null);
 useEffect(()=>setSlot(document.querySelector('.topbar .global-controls')),[]);
 const {save,dispatch}=useGame();const [closed,setClosed]=useState(true),[lift,setLift]=useState(0);
 function close(){setClosed(true);requestAnimationFrame(()=>launch.current?.focus({preventScroll:true}));}
 const index=stages.findIndex((_,i)=>save.evidence.some(e=>e.id===`E0${i+1}`)&&(save.restoration?.[i]??0)<3);
 const [celebrate,setCelebrate]=useState<number|null>(null);
 const stage=celebrate??index;if(stage===null||stage<0)return null;
 const step=save.restoration?.[stage]??0,done=step===3;
 // 천을 한 번 끌어 걷으면 부품 두 개가 차례로 찰칵 끼워지고 전시대가 밝아진다(저장은 그대로 세 걸음).
 function advance(){for(let k=step+1;k<=3;k++)dispatch({type:'restoreWorkshop',stage:stage!,step:k});playSound('success');setCelebrate(stage);}
 if(closed)return slot?createPortal(<button ref={launch} className="workshop-return icon-button" aria-label="공방 복구 작업대 열기" title="공방 복구 작업대" onClick={()=>setClosed(false)}><Icon name="tool"/></button>,slot):null;
 return <section className={`workshop-restoration ${done?'unveiled':''}`} aria-label="공방 복구 작업대" onKeyDown={e=>{e.stopPropagation();if(e.key==='Escape')close();}}><header><strong>{stages[stage].name} · 전시 준비</strong><button aria-label="작업대 접기" onClick={close}>−</button></header>
 <div className="workshop-display"><div className="workshop-machine" aria-hidden="true"><img className={`gear ${step>0||lift>=40?'snapped':''}`} src={GEAR} alt="" draggable={false}/><img className="exhibit" src={`/assets/generated/workshops/ws-${stage+1}.webp`} alt="" draggable={false}/><img className={`gear ${step>1||lift>=70?'snapped':''}`} src={GEAR} alt="" draggable={false}/></div><div className="workshop-cloth" style={{transform:`translateY(-${done?110:lift}%)`}} aria-hidden="true">물질 공방</div></div>
 <p role="status">{done?restored[stage][1]:'천을 위로 걷어 전시대를 밝혀 줘!'}</p>
 {!done&&<><label className="workshop-lift">천 걷기 <input aria-label="전시대 천 걷기" type="range" min="0" max="100" step="10" value={lift} onChange={e=>{const v=+e.target.value;setLift(v);if(v===100)advance();}}/></label><button onClick={()=>{setLift(100);advance();}}>천 끝을 잡아 걷기 ↑</button></>}
 {done&&<button onClick={()=>{setCelebrate(null);setLift(0);}}>전시 완성! 지도 계속 보기</button>}
 </section>;
}
