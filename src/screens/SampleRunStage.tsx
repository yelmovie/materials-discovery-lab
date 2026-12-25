import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {useGame} from '../state/GameContext';
import {shortNames} from '../domain/model';
import {runStations,runZones,zoneProgress,isRecorded,partnerOf,askOptions,askAnswer,wrongParts,type RunAction,type RunStation} from '../domain/runStage';
import {playSound,playMove} from '../services/audio';
import {playLine,stopLine} from '../services/lineVoice';
import {voiceFor} from '../domain/voiceLines';
import type {RunStage,RunStatus,RunHint} from '../game/run-stage/engine';
// 두 시험 이름을 「누르기와 당기기」처럼 잇는다(받침이 있으면 「과」). 줄이 「·」로 시작하지 않게 한다.
const both=(names:string[])=>names.length<2?names.join(''):`${names[0]}${(names[0].charCodeAt(names[0].length-1)-0xac00)%28?'과':'와'} ${names[1]}`;
import './run-stage.css';
const hasBatchim=(w:string)=>(w.charCodeAt(w.length-1)-0xac00)%28>0;

/** S03 as a 3D walkway. This file is the overlay (pad, buttons, progress,
 * description choices) and the rule link: a right description is sent through
 * the same `observe` action as the classic screen, so the saved ids match. */
const watch:Record<RunAction,string>={
 stomp:'밟고 있을 때 발판이 점선보다 낮아지는지, 내려온 뒤 점선 높이로 돌아오는지 봐요.',
 pull:'당기는 동안 끈 끝이 점선 밖으로 나가는지, 놓은 뒤 점선 안으로 돌아오는지 봐요.',
 light:'손전등을 켰을 때 재료 뒤 별 표시가 밝아지는지 봐요.',
 drop:'물방울이 둥글게 남는지, 짙은 자국으로 번지는지 봐요.',
};
const hintText:Record<RunHint,string>={
 'hold-longer':'조금 더 오래 꾹 누르고 있어요!',
 bump:'앗! 방해꾼이 지나갈 때를 기다리거나 뛰어넘어요.',
 'step-off':'발판에서 내려와 모양을 살펴봐요.',
 'let-go':'이제 손을 떼고 모양이 돌아오는지 봐요.',
 respawn:'구역 입구로 돌아왔어요.',
};
const directions=[['up','위로 이동'],['left','왼쪽으로 이동'],['down','아래로 이동'],['right','오른쪽으로 이동']] as const;
interface Props {onGuide:(text:string,focus?:string)=>void;onClassic:(failed?:boolean)=>void}

export default function SampleRunStage({onGuide,onClassic}:Props){
 const {save,dispatch}=useGame();
 const root=useRef<HTMLDivElement>(null),host=useRef<HTMLDivElement>(null),stage=useRef<RunStage|null>(null),labels=useRef(new Map<string,HTMLElement>()),misses=useRef<Record<string,number>>({});
 const [ready,setReady]=useState(false),[run,setRun]=useState<RunStatus>({near:null,canAct:false,onPad:false,busy:false});
 // with: the sample's other test, waiting in `pending` to be asked together. redo: the tests a wrong pick sends back; until then the choices stay locked.
 const [prompt,setPrompt]=useState<{id:string;with?:string;answer:string;feedback:string;redo?:string[]}|null>(null),[hint,setHint]=useState(''),[moved,setMoved]=useState(false);
 const [pending,setPending]=useState<string[]>([]),pendingRef=useRef(pending),saveRef=useRef(save);pendingRef.current=pending;saveRef.current=save;
 const recorded=useMemo(()=>runStations.filter(s=>isRecorded(save,s)).map(s=>s.id),[save.observations]);
 const progress=zoneProgress(save),allDone=recorded.length===runStations.length,next=runStations.find(s=>!isRecorded(save,s)&&!pending.includes(s.id))??null;
 const classic=useRef(onClassic);classic.current=onClassic;
 const label=useCallback((id:string)=>(element:HTMLElement|null)=>{if(element)labels.current.set(id,element);else labels.current.delete(id);},[]);

 useEffect(()=>{
  const rootElement=root.current,hostElement=host.current;if(!rootElement||!hostElement)return;
  // A fresh canvas per mount: a released drawing context is never reused.
  const canvas=document.createElement('canvas');canvas.className='run-canvas';canvas.setAttribute('aria-hidden','true');hostElement.append(canvas);
  let cancelled=false,created:RunStage|null=null;
  void import('../game/run-stage/engine').then(async engine=>{
   const made=await engine.createRunStage(rootElement,canvas,labels.current,{
    onTested:id=>{
     // The first of a sample's two tests waits (shown as done on the course) and is asked with the second.
     const station=runStations.find(s=>s.id===id)!,partner=partnerOf(station);
     if(partner&&!isRecorded(saveRef.current,partner)&&!pendingRef.current.includes(partner.id)){
      const name=shortNames[station.sampleId];setPending(p=>[...p,id]);setHint(`${name}${hasBatchim(name)?'은':'는'} 한 번 더 시험하고 같이 적어요.`);return;
     }
     setPrompt({id,with:partner&&pendingRef.current.includes(partner.id)?partner.id:undefined,answer:'',feedback:''});
    },
    onStatus:status=>{setRun(status);if(status.near)setMoved(true);},
    onHint:kind=>{setHint(hintText[kind]);if(kind==='bump')playSound('retry');},
    onMove:kind=>{playMove(kind);},
    onLost:()=>classic.current(true),
   });
   if(cancelled){made.dispose();return;}
   created=made;stage.current=made;(rootElement as HTMLDivElement&{__runStage?:RunStage}).__runStage=made;setReady(true);
  }).catch(()=>{if(!cancelled)classic.current(true);});
  return()=>{cancelled=true;created?.dispose();stage.current=null;canvas.remove();};
 },[]);
 useEffect(()=>{if(ready)stage.current?.setRecorded([...recorded,...pending]);},[ready,recorded,pending]);
 useEffect(()=>{stage.current?.setPaused(!!prompt);},[prompt,ready]);
 useEffect(()=>{if(!hint)return;const timer=setTimeout(()=>setHint(''),2600);return()=>clearTimeout(timer);},[hint]);
 useEffect(()=>{if(run.busy)playSound(runStations.find(s=>s.id===run.near)?.action==='drop'?'pour':'experiment');},[run.busy]);

 const nearStation=runStations.find(s=>s.id===run.near),nearZone=nearStation?runZones[nearStation.zone]:null;
 const asked=prompt?runStations.find(s=>s.id===prompt.id)!:null,askedZone=asked?runZones[asked.zone]:null;
 const ask:RunStation[]=prompt?[prompt.with,prompt.id].filter(Boolean).map(id=>runStations.find(s=>s.id===id)!):[];
 const stuck=!!asked&&(misses.current[asked.id]??0)>=3;
 // 단단이가 막힌 관찰의 볼 곳을 읽어 준다.
 const stuckLine=stuck?watch[asked.action]:'';
 useEffect(()=>{if(!stuckLine)return;playLine(voiceFor(stuckLine));return stopLine;},[stuckLine]);
 function pick(option:string){
  if(!asked||!prompt||prompt.feedback)return;
  const wrong=wrongParts(ask,option);
  if(!wrong.length){
   for(const s of ask)dispatch({type:'observe',experiment:s.experiment,sampleId:s.sampleId,answer:askAnswer([s])});
   setPending(p=>p.filter(id=>!ask.some(s=>s.id===id)));
   playSound('success');setPrompt(null);setHint(`${shortNames[asked.sampleId]} 관찰 기록 완료!`);stage.current?.celebrate();
  }else{
   misses.current[asked.id]=(misses.current[asked.id]??0)+1;playSound('retry');
   // Only where to look again, never the answer: the zone whose part did not match is tested again.
   const where=ask.length>1?`${both(wrong.map(s=>runZones[s.zone].name))} 시험을 `:'';
   setPrompt({...prompt,answer:option,feedback:`「다시 시험하기」로 ${where}다시 봐요.`,redo:wrong.map(s=>s.id)});
  }
 }
 function retest(){
  if(!prompt)return;const redo=prompt.redo??[prompt.id],kept=ask.map(s=>s.id).filter(id=>!redo.includes(id));
  for(const id of redo)stage.current?.resetStation(id);
  setPending(p=>[...p.filter(id=>!redo.includes(id)&&!kept.includes(id)),...kept]);setPrompt(null);
 }

 const guide=!ready?['시험 길을 준비하고 있어요…']
  :prompt?(ask.length>1?['두 시험에서 본 것을 함께 골라요.','두 시험']:[`${askedZone!.lookFor}의 변화를 떠올려 골라요.`,askedZone!.lookFor])
  :run.onPad?['발판에서 내려와 모양이 돌아오는지 봐요.','내려와']
  :run.busy&&nearZone?[`${nearZone.lookFor}${hasBatchim(nearZone.lookFor)?'을':'를'} 잘 봐요.`,nearZone.lookFor]
  :nearStation&&nearStation.action==='stomp'&&!isRecorded(save,nearStation)?['「점프」로 발판에 뛰어올라 밟아요.','점프']
  :nearStation&&run.canAct&&!isRecorded(save,nearStation)?[nearStation.action==='pull'?'「당기기」를 꾹 누르고 있어요.':`「${nearZone!.actionLabel}」 버튼으로 시험해요.`,nearZone!.actionLabel]
  :allDone?['네 가지 시험을 모두 비교했어요!']
  :next?[`${runZones[next.zone].name} 구역의 ${shortNames[next.sampleId]} 재료로 걸어가요.`,shortNames[next.sampleId]]:[''];
 useEffect(()=>{onGuide(guide[0],guide[1]);},[guide[0],guide[1]]);

 // Nothing to press yet: the sample to walk to is the one thing that glows.
 const walkTo=ready&&!prompt&&!run.onPad&&!(nearStation&&!isRecorded(save,nearStation))?next?.id:undefined;
 // A name tag is not a button, so the arrow that walks toward that sample is what glows.
 const [towards,setTowards]=useState<string|null>(null);
 useEffect(()=>{const target=runStations.find(s=>s.id===walkTo);if(!target){setTowards(null);return;}
  const tick=()=>{const x=stage.current?.debug().x;setTowards(x===undefined?null:target.x>x+.4?'right':target.x<x-.4?'left':null);};
  tick();const timer=setInterval(tick,300);return()=>clearInterval(timer);},[walkTo]);
 // Standing on a pad, stepping off (any side) is the next move; a stomp station waits for 점프.
 const arrow=run.onPad?'right':towards,stomp=!run.onPad&&nearStation?.action==='stomp'&&!isRecorded(save,nearStation);
 const actionLabel=nearZone&&nearStation?.action!=='stomp'?nearZone.actionLabel:'시험하기';
 return <div ref={root} className="run-stage" data-pending={pending.join(' ')} data-run-ready={ready} data-near={run.near??''} data-can-act={run.canAct} data-on-pad={run.onPad} data-busy={run.busy} data-prompt={prompt?.id??''}>
  <div ref={host} className="run-canvas-host"/>
  {!ready&&<div className="run-loading loading" role="status">시험 길을 준비하고 있어요…</div>}
  <div className="run-labels" aria-hidden="true">
   {runZones.map((zone,i)=><span key={zone.experiment} ref={label(`zone-${i}`)} className={`run-sign ${progress[i].done===progress[i].total?'done':''}`}><b>{i+1}</b>{zone.name}</span>)}
   {runStations.map(s=><span key={s.id} ref={label(s.id)} className={`run-label ${recorded.includes(s.id)?'done':''} ${next?.id===s.id?'next':''}`}><img src={`/assets/generated/materials/${s.sampleId}.webp`} alt="" draggable={false}/>{shortNames[s.sampleId]}{recorded.includes(s.id)?' ✓':''}</span>)}
   <span ref={label('guide')} className="run-sign guide">{allDone?'모두 비교했어요!':'단단이'}</span>
  </div>
  <div className="run-top">
   <div className="run-chips" role="status" aria-label="시험 진행">{progress.map(({zone,done,total},i)=><span key={zone.experiment} className={done===total?'done':''}><b>{i+1}</b>{zone.name} {done}/{total}{done===total?' ✓':''}</span>)}</div>
   <button type="button" className="run-classic" onClick={()=>onClassic()}>기존 방식으로 하기</button>
  </div>
  {ready&&!moved&&!prompt&&<p className="run-tip">방향 버튼으로 걷고 <b>점프</b>로 발판에 올라가요<small>키보드: 방향키·WASD 걷기 · Space 점프 · E 시험</small></p>}
  {hint&&!prompt&&<p className="run-hint" role="status">{hint}</p>}
  <div className="run-controls" hidden={!ready||!!prompt}>
   <div className="run-pad" aria-label="연구원 이동">{directions.map(([direction,name])=><button key={direction} type="button" data-run-direction={direction} data-next-action={arrow===direction||undefined} className={`direction-${direction}`} aria-label={name}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg></button>)}</div>
   <div className="run-buttons">
    <button type="button" className="run-action" disabled={!run.canAct} data-next-action={run.canAct&&!!nearStation&&!isRecorded(save,nearStation)||undefined} aria-label={nearStation?.action==='pull'?`${actionLabel} (꾹 누르기)`:actionLabel}>{actionLabel}{nearStation?.action==='pull'&&run.canAct&&<small>꾹 누르기</small>}</button>
    <button type="button" className="run-jump" aria-label="점프" data-next-action={stomp||undefined}>점프</button>
   </div>
  </div>
  {prompt&&asked&&<section className="run-prompt tool-panel" aria-live="polite">
   <h3><img src={`/assets/generated/materials/${asked.sampleId}.webp`} alt="" draggable={false}/>{shortNames[asked.sampleId]}{ask.length>1?`: ${both(ask.map(s=>runZones[s.zone].name))}`:''}에서 본 것은?</h3>
   {/* 안내 글은 보기 위에 둔다. 아래에 끼우면 바닥에 붙은 판이 자라 보기가 밀려 올라가고, 같은 자리를 다시 누르면 다른 보기가 눌렸다. */}
   {prompt.feedback&&<p className="sample-feedback retry" role="status">{prompt.feedback}</p>}
   {stuck&&<p className="run-stuck"><img src="/assets/characters/dandani.webp" alt="단단이" draggable={false}/><span>{watch[asked.action]}</span></p>}
   <div className="sample-answer-options" data-next-action={!prompt.feedback||undefined}>{askOptions(ask).map(option=><button key={option} type="button" disabled={!!prompt.feedback} className={`choice activity-choice ${prompt.answer===option?'selected is-wrong':''}`} aria-pressed={prompt.answer===option} onClick={()=>pick(option)}><span className="activity-choice-label">{option}</span>{prompt.answer===option?<span className="activity-choice-check" aria-hidden="true">↻</span>:<span aria-hidden="true"/>}</button>)}</div>
   <div className="stage-action-pair"><button type="button" className="secondary full" data-next-action={!!prompt.feedback||undefined} onClick={retest}>다시 시험하기 ↻</button>{stuck&&<button type="button" className="secondary full" onClick={()=>onClassic()}>기존 방식으로 하기</button>}</div>
  </section>}
 </div>;
}
