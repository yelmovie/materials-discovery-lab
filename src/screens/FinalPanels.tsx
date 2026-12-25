import {useState,useEffect,useRef} from 'react';
import Certificate from './Certificate';
import {useGame} from '../state/GameContext';
import {Icon} from '../components/Icon';
import {clickSound,setLevel,setMediaQuiet,voiceTurn} from '../services/audio';
import {evidenceNames,canFinalize,voiceOff,type Phase} from '../domain/model';
// 코어에 잇는 물대포의 세 가지(2026-12-11 공기 물대포): 고체·액체·기체.
const CANNON_PARTS=[{state:'고체',name:'플라스틱 병',art:'/assets/generated/cannon/bottle.webp'},{state:'액체',name:'물',art:'/assets/generated/cards/raindrop.webp'},{state:'기체',name:'펌프로 넣은 공기',art:'/assets/generated/air-pump.webp'}];
export default function FinalPanels({navigate}:{navigate:(phase:Phase)=>void}){
 const {save,demo,dispatch}=useGame();const phase=save.lastPhase;const [lever,setLever]=useState(0),[hold,setHold]=useState(false),[time,setTime]=useState(0);const activated=useRef(false),drag=useRef<{x:number;y:number;start:number;moved:boolean}|null>(null);
 const valid=canFinalize(save);
 useEffect(()=>{if(!hold)return;const started=performance.now();const t=setInterval(()=>{if(performance.now()-started>=230)setLever(v=>Math.min(100,v+5));},70);const stop=()=>setHold(false);window.addEventListener('blur',stop);return()=>{clearInterval(t);window.removeEventListener('blur',stop);};},[hold]);
 useEffect(()=>{if(lever===100&&valid&&!activated.current){activated.current=true;dispatch({type:'core'});clickSound(true);navigate('ending');}},[lever,valid]);
 useEffect(()=>{if(phase!=='ending')return;setTime(0);const started=Date.now();const t=setInterval(()=>setTime(Date.now()-started),100);return()=>clearInterval(t);},[phase]);
 useEffect(()=>{if(phase==='ending'&&time>=8000)navigate('certificate');},[time,phase]);
 // 엔딩 문구가 바뀔 때마다 공방장 토리가 그 문구를 읽는다(ElevenLabs Aria, docs/VOICE-FILL-20261118.json).
 const endingLine=phase==='ending'?(time<2500?0:time<5000?1:2):-1,quietVoice=voiceOff(save.settings);
 // 탭을 숨기면 다른 목소리처럼 그 자리에서 멈춘다(문구는 화면에 남아 있다).
 useEffect(()=>{
  if(endingLine<0||quietVoice||document.hidden)return;
  const audio=new Audio(`/assets/audio/npc-elevenlabs/tori-ending-${endingLine}.mp3`),release=()=>setMediaQuiet('ending',false);
  const stop=()=>{audio.onplaying=audio.onended=audio.onerror=null;audio.pause();audio.removeAttribute('src');audio.load();release();voiceTurn('ending',null);};
  const hidden=()=>{if(document.hidden)stop();};
  setLevel(audio,.8);audio.onplaying=()=>setMediaQuiet('ending',true);audio.onended=audio.onerror=release;
  voiceTurn('ending',stop);
  void audio.play().catch(release);
  document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',stop);
  return()=>{document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',stop);stop();};
 },[endingLine,quietVoice]);
 if(!valid&&phase!=='certificate'&&!demo)return <div className="final-card"><h2>물대포로 제작소 세 곳을 먼저 고쳐 줘</h2><p>화분, 렌즈, 창문을 모두 고치면 코어를 켤 수 있어.</p><button className="primary" onClick={()=>navigate('activity')}>물대포로 돌아가기</button></div>;
 if(phase==='report')return <div className="final-card report">
  <div className="evidence-report">{save.evidence.map(e=>{
   const workshop=Number(e.id.slice(1));
   return <article key={e.id}>
    <img className="report-art" src={`/assets/generated/workshops/ws-${workshop}.webp`} alt=""/>
    <h3>{evidenceNames[workshop-1]}</h3>
    <p>{e.id==='E01'?'천 · 금속 · 나무로 이루어진 우산':e.id==='E02'?`모형 실험 관찰 기록 ${save.observations.length}개`:e.id==='E03'?'나무토막 모양 · 옮긴 물의 양 · 모래알 관찰':e.id==='E04'?'같은 깊이에서 컵을 곧게·기울여 비교':'공기 물대포로 세 가지 일 해결'}</p>
   </article>;
  })}</div>
  <button className="primary" onClick={()=>{dispatch({type:'report'});navigate('core');}}>연구 보고서 전달하기 →</button>
 </div>;
 if(phase==='core'){
  const lit=CANNON_PARTS.filter((_,i)=>lever>=(i+1)*33);
  return <div className="final-card core-panel">
   <div className="core-layout">
    <div className={`core-device painted-core ${lever>0?'charging':''}`} style={{'--charge':lever/100} as React.CSSProperties}>
     <img className="core-art" src="/assets/generated/material-core.webp" alt="공방 코어" draggable={false}/>
     {CANNON_PARTS.map((p,i)=><i key={p.name} className={`core-socket socket-${i} ${lit.includes(p)?'lit':''}`} aria-hidden="true"/>)}
     <span className="sr-only" role="status">{Math.round(lever)}%</span>
    </div>
    <div className="stack">
     <ol className="core-links" aria-label="연결할 물대포의 세 가지">{CANNON_PARTS.map(p=><li key={p.name} className={lit.includes(p)?'lit':''}>
      <img className="material-thumb" src={p.art} alt="" aria-hidden="true" draggable={false}/>
      <b>{p.state} · {p.name}</b>
      <span className="sr-only">{lit.includes(p)?'연결됨':'연결 대기'}</span>
     </li>)}</ol>
     <button className="primary core-step" data-next-action="true" aria-describedby="core-gesture"
      onPointerDown={e=>{if(e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,start:lever,moved:false};}}
      onPointerMove={e=>{const d=drag.current;if(!d)return;const reach=Math.max(e.clientX-d.x,d.y-e.clientY);if(reach>6)d.moved=true;if(d.moved)setLever(Math.max(d.start,Math.min(100,d.start+reach/1.6)));}}
      onLostPointerCapture={()=>{setTimeout(()=>{drag.current=null;},0);}}
      onKeyDown={e=>{if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault();}}
      onClick={()=>{if(drag.current?.moved)return;setHold(true);}}>코어 연결하기 <Icon name="next"/></button>
     <p id="core-gesture">위로 끌거나 한 번 눌러요.</p>
    </div>
   </div>
  </div>;
 }
 if(phase==='ending')return <div className="ending-panel"><h1>{time<2500?'코어에 빛이 돌아왔어!':time<5000?'다섯 공방이 다시 움직여!':'관찰 기록이 발명에 쓰였어!'}</h1><div className="restored-buildings">{['재료 선반','시험 장치','물 배관','공기 펌프','제작 설비'].map((name,i)=><div className={time>i*650?'lit':''} key={name}><img className="workshop-art" src={`/assets/generated/workshops/ws-${i+1}.webp`} alt="" draggable={false}/>{name}</div>)}</div><img className="ending-cannon" src="/assets/generated/cannon/water-cannon.webp" alt="완성한 공기 물대포" draggable={false}/><button className="secondary" onClick={()=>navigate('certificate')}>연출 건너뛰기 →</button></div>;
 return <Certificate/>;
}
