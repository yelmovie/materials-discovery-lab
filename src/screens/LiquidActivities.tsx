
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {shuffled} from '../domain/challenges';
import {useGame} from '../state/GameContext';
import {transfer} from '../domain/model';
import {useExperimentPlayback} from '../components/ExperimentPlayback';
import {playSound} from '../services/audio';
import {Choice,Panel,ExperimentCanvas,useActivityGuide} from './activity-kit';
import {SandPourLab,sandPoured,sandPourDuration} from './SandPourLab';
import './liquid-activities.css';
const sequence=[[0,1],[1,2],[2,0]] as const;
const pourActions=['넓은 용기에 붓기','길쭉한 용기에 붓기','처음 컵에 붓기'];
const settled=(step:number)=>step===1?[0,1000,0]:step===2?[0,0,1000]:[1000,0,0];

export function Liquid({prediction,onNext}:{prediction:ReactNode;onNext?:()=>void}){
 const {save}=useGame(),c=save.checkpoints;
 const available=c.liquidStep===3&&save.predictions.liquidConclusion==='same';
 const [view,setView]=useState<'water'|'sand'>(()=>available&&((c.sandStep??0)>0||c.sand)?'sand':'water');
 const [startPour,setStartPour]=useState(false);
 return view==='sand'&&available?<SandTransfer startPour={startPour} onNext={onNext} onWater={()=>setView('water')}/>:<Water prediction={prediction} onSand={()=>{setStartPour(true);setView('sand');}}/>;
}
function Water({prediction,onSand}:{prediction:ReactNode;onSand:()=>void}){
 const {save,dispatch}=useGame(),step=save.checkpoints.liquidStep;
 const [volumes,setVolumes]=useState(()=>settled(step)),[pouring,setPouring]=useState(false),[auto,setAuto]=useState(false),[tilt,setTilt]=useState(0);
 const correct=save.predictions.liquidConclusion==='same',wrong=save.predictions.liquidConclusion==='change';
 const sandStep=save.checkpoints.sandStep??0;
 const sandEntry=save.checkpoints.sand||sandStep===3?'모래알 관찰로 돌아가기':sandStep>0?'모래 붓기 이어서 보기':'모래 붓기 시작';
 useActivityGuide(!save.predictions.S06?'먼저 예상을 골라요.':step<3?'컵을 끌어 기울이거나 「물 붓기」를 눌러요.':wrong?'「물 다시 옮겨 보기」로 물을 다시 부어 봐요.':!correct?'처음 컵의 점선과 물높이를 보고 골라요.':'이제 모래를 부어 봐요.',!save.predictions.S06?'예상':step<3?'물 붓기':wrong?'물 다시 옮겨 보기':!correct?'점선':sandEntry);
 useEffect(()=>{setVolumes(settled(step));setPouring(false);setTilt(0);},[step]);
 useEffect(()=>{if(step<3&&volumes[sequence[step][1]]===1000){setPouring(false);dispatch({type:'liquid',step:step+1});}},[volumes,step]);
 // 「물 붓기」 한 번으로 세 용기를 차례로 옮긴다. 받은 용기의 물높이를 견줘 볼 틈을 두고 다음으로 넘어간다.
 const start=()=>{setAuto(true);setPouring(true);playSound('pour');};
 useEffect(()=>{
  if(!auto||pouring)return;
  if(step>=3){setAuto(false);return;}
  const timer=setTimeout(start,save.settings.reducedMotion?500:1400);return()=>clearTimeout(timer);
 },[auto,pouring,step]);
 useEffect(()=>{
  const stop=()=>{setPouring(false);setAuto(false);};window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);
  return()=>{window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop);};
 },[]);
 useEffect(()=>{
  if(!pouring||step>=3)return;
  // 컵이 받는 용기 위로 들려 기울 때까지(약 0.3초) 기다렸다가 물이 줄기 시작한다.
  let wait=save.settings.reducedMotion?0:7;
  const timer=setInterval(()=>{if(wait-->0)return;const [from,to]=sequence[step];setVolumes(v=>transfer(v,from,to,34));},50);
  return()=>clearInterval(timer);
 },[pouring,step]);
 // 손으로 기울이는 동안만 붓는다: 입구에 닿는 기울기(0.6)부터 나오고, 더 기울일수록 빨리(단추와 같은 34까지) 나온다. 손을 떼면 멈춘다.
 const flowing=tilt>=.6?Math.round(10+24*Math.min(1,(tilt-.6)/.4)):0,poured=useRef(false);
 useEffect(()=>{
  if(!flowing||step>=3||pouring){poured.current=false;return;}
  if(!poured.current){poured.current=true;playSound('pour');}
  const timer=setInterval(()=>{const [from,to]=sequence[step];setVolumes(v=>transfer(v,from,to,flowing));},50);
  return()=>clearInterval(timer);
 },[flowing,step,pouring]);
 useExperimentPlayback({label:'세 용기 순서대로 물 붓기',enabled:!!save.predictions.S06&&step<3,run:async flow=>{
  setPouring(false);setAuto(false);let current=[...volumes];
  for(let stage=step;stage<3;stage++){const [from,to]=sequence[stage];while(current[from]>0){if(flow.isStopped())return;current=transfer(current,from,to,100);setVolumes([...current]);await flow.wait(save.settings.reducedMotion?45:90);}await flow.wait(180);}
 }});
 return <div className="activity-grid liquid-stage"><div className="workspace"><ExperimentCanvas kind="liquid" volumes={volumes} reduced={save.settings.reducedMotion} pour={save.predictions.S06&&step<3?sequence[step]:undefined} moving={pouring} onHold={pouring||auto?undefined:down=>{if(down)start();}} onTilt={pouring||auto||!save.predictions.S06||step>=3?undefined:setTilt}/>
 {save.predictions.S06&&<div className="water-balance" aria-live="off">
  <strong>{correct?'흘리지 않고 되돌렸어요':'흘리거나 더하지 않아요'}</strong>
 </div>}
 </div><div className="tools">{prediction}{!save.predictions.S06?null:step<3?<Panel title={`${step+1}/3 ${pourActions[step]}`}>
 <button className="primary full" data-next-action={!(pouring||auto)||undefined} disabled={pouring||auto} onClick={start}>{pouring||auto?'붓는 중…':'물 붓기'}</button></Panel>:<Panel title="처음 컵에 돌아온 물의 양은?">
 {/* 2026-12-26 보기 차례는 저장마다 섞고, 「물의 양도 달라져」를 고르면 두 보기가 닫힌다. 「물 다시 옮겨 보기」(repeatLiquid가 고른 답을 지운다)로 다시 부어 보면 열린다. */}
 <div className="stage-conclusion-options" data-next-action={!correct&&!wrong||undefined}>{shuffled(['same','change'] as const,save.design.attemptId+'S06').map(v=>v==='same'?<Choice key={v} disabled={wrong} ariaLabel="용기에 따라 모양은 바뀌지만, 돌아온 물의 양은 같아." selected={correct} onClick={()=>dispatch({type:'prediction',key:'liquidConclusion',value:'same'})}>물의 양은 같아</Choice>:<Choice key={v} disabled={wrong} selected={wrong} wrong onClick={()=>dispatch({type:'prediction',key:'liquidConclusion',value:'change'})}>물의 양도 달라져</Choice>)}</div>
 {correct&&<button className="primary full sand-entry" data-next-action="true" onClick={onSand}>{sandEntry} <span aria-hidden="true">→</span></button>}
 <button className="secondary full" data-next-action={wrong||undefined} onClick={()=>dispatch({type:'repeatLiquid'})}>물 다시 옮겨 보기</button>
 </Panel>}</div></div>;
}
function SandTransfer({startPour,onNext,onWater}:{startPour:boolean;onNext?:()=>void;onWater:()=>void}){
 const {save,dispatch}=useGame(),c=save.checkpoints,step=c.sandStep??0;
 const legacy=c.sandStep===undefined&&save.completedScreens.includes('S06')&&c.sand;
 const zoom=c.sand&&(step===3||legacy);
 const reduced=save.settings.reducedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const [elapsed,setElapsed]=useState(0),[running,setRunning]=useState(startPour&&!zoom&&step<3),[automatic,setAutomatic]=useState(false);
 const clock=useRef(0),busy=running||automatic,duration=sandPourDuration(reduced),settleTime=reduced?380:700;
 const [from,to]=sequence[Math.min(step,2)];
 const volumes=step===3?settled(step):transfer(settled(step),from,to,sandPoured(elapsed,reduced));
 const correct=save.predictions.sandConclusion==='solid',wrong=save.predictions.sandConclusion==='liquid';
 const nextButton=useRef<HTMLButtonElement>(null),answers=useRef<HTMLDivElement>(null);
 const canContinue=!!onNext&&correct&&zoom;
 const pourLabel=step>0||elapsed>0?'계속 붓기':'모래 붓기 시작';

 useEffect(()=>{
  if(!running||step>=3)return;
  let frame=0;
  const start=performance.now()-clock.current;
  const tick=(now:number)=>{
   clock.current=Math.min(duration,now-start);
   if(clock.current>=duration){
    clock.current=-settleTime;
    setElapsed(0);
    if(step===2)setRunning(false);
    dispatch({type:'sandTransfer',step:step+1});
    return;
   }
   setElapsed(Math.max(0,clock.current));
   frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);
  const stop=()=>{
   cancelAnimationFrame(frame);
   setRunning(false);
  };
  const background=()=>{if(document.hidden)stop();};
  window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',background);
  return()=>{
   cancelAnimationFrame(frame);
   window.removeEventListener('blur',stop);
   document.removeEventListener('visibilitychange',background);
  };
 },[running,step,duration,settleTime,dispatch]);

 useEffect(()=>{
  if(step!==3||zoom)return;
  const timer=window.setTimeout(()=>dispatch({type:'sand'}),settleTime);
  return()=>window.clearTimeout(timer);
 },[step,zoom,settleTime,dispatch]);

 useEffect(()=>{
  if(canContinue)nextButton.current?.focus({preventScroll:true});
  else if(zoom)answers.current?.focus({preventScroll:true});
 },[zoom,canContinue]);

 useExperimentPlayback({label:'모래 옮겨 붓기',enabled:!zoom&&!busy&&step<3,run:async flow=>{
  setAutomatic(true);
  try{
   for(let stage=step;stage<3;stage++){
    while(clock.current<duration){
     const tick=Math.min(24,duration-clock.current);
     await flow.wait(tick);
     if(flow.isStopped())return;
     clock.current+=tick;
     setElapsed(Math.max(0,clock.current));
    }
    clock.current=-settleTime;
    setElapsed(0);
    dispatch({type:'sandTransfer',step:stage+1});
   }
  }finally{setAutomatic(false);}
 }});

 const guide=zoom?(correct?'':'확대한 모래알의 모양을 봐요.')
  :step===3?'처음 컵에 모래가 돌아왔어요.':busy?'모래가 어떻게 쌓이는지 봐요.':'';
 useActivityGuide(guide);

 function restart(){
  clock.current=0;
  setElapsed(0);
  setRunning(true);
  dispatch({type:'repeatSand'});
 }
 return <div className="activity-grid liquid-stage sand-transfer-stage"><div className="workspace">
  {zoom?<ExperimentCanvas kind="sand"/>:<SandPourLab volumes={volumes} step={step} from={from} to={to} elapsed={elapsed} moving={busy} reduced={reduced}/>}
  <div className="sand-transfer-progress" aria-label="모래를 붓는 순서">
   {legacy?<span>이전에 남긴 모래알 관찰 기록</span>:pourActions.map((action,i)=><span key={action} aria-current={step===i?'step':undefined} className={step>i?'done':''}>{step>i?action.replace(/에 붓기$/,'')+' ✓':action}</span>)}
  </div>
 </div><div className="tools"><Panel title={zoom?'모래알 하나는 어떤 상태일까요?':'모래 옮기기'}>
  {!zoom&&step<3?<>
   {automatic?<p role="status">모래를 붓고 있어요.</p>:<button className={`${running?'secondary':'primary'} full sand-pour-button`} data-next-action={!running||undefined} onClick={()=>setRunning(!running)}>{running?'잠깐 멈추기':pourLabel}</button>}
  </>:!zoom?<p role="status">모래알을 확대하고 있어요.</p>:<>
   <div className="stage-conclusion-options" ref={answers} tabIndex={-1} role="group" aria-label="모래알의 상태 고르기" data-next-action={!correct||undefined}>
    <Choice selected={wrong} wrong onClick={()=>dispatch({type:'prediction',key:'sandConclusion',value:'liquid'})}>액체야</Choice>
    <Choice selected={correct} onClick={()=>dispatch({type:'prediction',key:'sandConclusion',value:'solid'})}>고체야</Choice>
   </div>
   {wrong&&<p className="sand-feedback" role="alert">알갱이 하나의 모양을 봐요. 옮기기 전과 같을까요?</p>}
   {correct&&<p className="sand-result" role="status">맞아요! 모양이 그대로예요.</p>}
   {canContinue&&<button ref={nextButton} className="primary full sand-next" data-next-action="true" onClick={onNext}>다음 <span aria-hidden="true">→</span></button>}
   <details className="sand-replay">
    <summary>다시 보기</summary>
    <div className="sand-secondary">
     <button className="secondary full" onClick={restart}>모래 다시 붓기</button>
     <button className="secondary full" onClick={onWater}>물 비교 다시 보기</button>
    </div>
   </details>
  </>}
 </Panel></div></div>;
}
