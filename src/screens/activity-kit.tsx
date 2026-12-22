// 2026-11-21 3-4단계: Activities.tsx에서 옮긴 활동 화면 공용 조각(안내 문장, 패널·선택 단추, 재료 그림). 내용은 그대로다.
import {createContext,useContext,useState,useEffect,lazy,type ReactNode} from 'react';
import {Modal} from '../components/Modal';
import {playSound} from '../services/audio';
export const ExperimentCanvas=lazy(()=>import('../game/ExperimentCanvas'));
export const hasBatchim=(w:string)=>(w.charCodeAt(w.length-1)-0xac00)%28>0;
export const needText={body:'모양을 유지하고 물에 젖지 않기',window:'빛이 지나가 안쪽이 보이기',bumper:'눌렀다 놓으면 원래 모양으로 돌아오기'};
export function Panel({title,children}:{title:string;children:ReactNode}){return <section className="tool-panel"><h3>{title}</h3>{children}</section>;}
// wrong: this pick was checked and is not it — it gets a "look again" mark instead of the green ✓.
export function Choice({children,selected,onClick,disabled=false,ariaLabel,wrong=false}:{children:ReactNode;selected:boolean;onClick:()=>void;disabled?:boolean;ariaLabel?:string;wrong?:boolean}){return <button className={`choice activity-choice ${selected?'selected':''} ${selected&&wrong?'is-wrong':''}`} aria-label={ariaLabel} aria-pressed={selected} onClick={()=>{playSound('select');onClick();}} disabled={disabled}><span className="activity-choice-label">{children}</span>{selected?<span className="activity-choice-check" aria-hidden="true">{wrong?'↻':'✓'}</span>:<span aria-hidden="true"/>}</button>;}
export function Info({label,title=label,children,next=false}:{label:string;title?:string;children:ReactNode;next?:boolean}){const [open,setOpen]=useState(false);return <><button className="stage-info-button" data-next-action={next||undefined} onClick={()=>setOpen(true)}>{label}</button>{open&&<Modal title={title} className="stage-detail-modal" onClose={()=>setOpen(false)}><h2>{title}</h2>{children}<button className="primary full" onClick={()=>setOpen(false)}>탐구로 돌아가기</button></Modal>}</>;}
export type ActivityCue={text:string;focus?:string};
export const GuideContext=createContext<((cue:ActivityCue)=>void)|null>(null);
export function useActivityGuide(text:string,focus?:string){const report=useContext(GuideContext);useEffect(()=>{report?.({text,focus});},[report,text,focus]);}
export function GuideText({text,focus}:ActivityCue){
 const start=focus?text.indexOf(focus):-1;
 if(start<0||!focus)return text;
 return <>{text.slice(0,start)}<strong className="guide-focus">{focus}</strong>{text.slice(start+focus.length)}</>;
}
/** 물체(만든 것)와 물질(만든 재료)을 나란히 적는 이름표(2026-12-22, 4과05-01). 아직 정하지 않은 재료는 ?로 둔다.
 *  재료가 바로 아래 목록(부품 → 재료, 고르는 재료)에 이미 있으면 materials를 빼고 아래를 가리킨다: 같은 재료 이름을 한 화면에 두 번 적지 않는다. */
export function ObjectMatter({object,materials}:{object:string;materials?:(string|undefined)[]}){
 return <dl className="object-matter"><div><dt>물체<span>(만든 것)</span></dt><dd>{object}</dd></div><div><dt>물질<span>(만든 재료)</span></dt><dd>{materials?materials.map(m=>m??'?').join(' · '):<><i aria-hidden="true">↓</i><span className="sr-only">아래 목록</span></>}</dd></div></dl>;
}
export function MaterialThumb({id}:{id:string}){return <img className="material-thumb" src={`/assets/generated/materials/${id}.webp`} alt="" aria-hidden="true" draggable={false} onError={e=>{e.currentTarget.style.display='none';}}/>;}
