import {useEffect,useState} from 'react';
import {useGame} from '../state/GameContext';
import {guidance} from '../domain/guidance';
import type {Screen} from '../domain/model';
import {playSound} from '../services/audio';
import {playLine,stopLine} from '../services/lineVoice';
import {voiceFor} from '../domain/voiceLines';

// 의뢰가 닫힌 동안: 첫 줄은 녹음이 있는 「탐구로 돌아가」 힌트.
const SHUT_HINTS=['생각이 막히면 탐구로 돌아가 비교했던 장면을 다시 봐요.','문제에서 무엇을 알아내야 하는지 먼저 읽어 봐요.','위쪽 「1 탐구」를 눌러 다시 보고 와요.'];
export function Companion({screen,shut=false}:{screen:Screen;shut?:boolean}){
 const {save}=useGame();const [open,setOpen]=useState(false),[level,setLevel]=useState(0);const hints=shut?SHUT_HINTS:guidance(save,screen);
 // 모루가 지금 보이는 힌트를 읽고, 말풍선을 닫으면 멈춘다.
 useEffect(()=>{if(!open)return;playLine(voiceFor(hints[level]));return stopLine;},[open,level,hints[level]]);
 return <div className="companion-dock">
  <button className="companion-button" aria-label="다람쥐 모루에게 힌트 묻기" aria-expanded={open} onClick={()=>{setOpen(!open);setLevel(0);playSound('hint');}}><img src="/assets/generated/companion.webp" alt=""/><span><b>힌트</b></span></button>
  {open&&<section className="companion-bubble" aria-label="모루의 단계별 힌트"><div><b>함께 생각해 보자 · {level+1}/3</b><button aria-label="힌트 닫기" onClick={()=>setOpen(false)}>×</button></div><p role="status">{hints[level]}</p>{level<2&&<button className="secondary" onClick={()=>{setLevel(level+1);playSound('hint');}}>조금 더 알려 줘 →</button>}</section>}
 </div>;
}
