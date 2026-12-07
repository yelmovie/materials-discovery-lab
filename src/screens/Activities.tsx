import {MakerMission} from '../components/MakerMission';
import {makerOrders} from '../domain/maker';
import {CONCEPT_SECONDS,keyConcepts} from '../domain/concepts';
import {useCallback,Suspense,useId,useState,useEffect,useRef} from 'react';
import {useGame} from '../state/GameContext';
import {missions,parts,partNames,shortNames,materials,experimentNames,requiredLinks,canComplete,canCompleteInvestigation,designReady,linkedCorrectly,currentResults,testNames,tests,comparableAir,evaluateTest,sampleColors,type Part,type Screen,type UmbrellaPart,type Test} from '../domain/model';
import {ChallengePanel,type ChallengeControls} from '../components/ChallengePanel';
import {challengesFor} from '../domain/challenges';
import {prePredictions,preKey} from '../domain/prePredictions';
import {Companion} from '../components/Companion';
import {GestureButton,type Gesture} from '../components/GestureButton';
import {DragBoard} from '../components/DragBoard';
import {SolidLab,AirLab} from '../components/MatterLab';
import {Modal} from '../components/Modal';
import {ExperimentPlaybackProvider,PlaybackButton,useExperimentPlayback} from '../components/ExperimentPlayback';
import {guidance} from '../domain/guidance';
import {playSound} from '../services/audio';
import {needText,Panel,Choice,Info,type ActivityCue,GuideContext,useActivityGuide,GuideText,MaterialThumb,ExperimentCanvas} from './activity-kit';
import {Samples,Assignments} from './PropertyActivities';
import {UmbrellaBlueprint} from './UmbrellaBlueprint';
import {Liquid} from './LiquidActivities';
import ObjectViewport from '../game/ObjectViewport';
import SampleRunStage from './SampleRunStage';
import './activity-stages.css';
// 다른 화면이 여기서 가져다 쓰던 이름(FinalPanels의 needText 등)은 그대로 열어 둔다.
export {needText,Panel,Choice,MaterialThumb} from './activity-kit';
// S03 opens as the 3D walkway; the classic screen stays as the fallback and for extra samples.
const RUN_VIEW_KEY='material-workshop-mission.s03-view';
let webgl:boolean|undefined;
function canDraw3d(){if(webgl===undefined){try{const canvas=document.createElement('canvas');webgl=!!(canvas.getContext('webgl2')||canvas.getContext('webgl'));}catch{webgl=false;}}return webgl;}
function firstSampleView(reduced:boolean,demo:boolean,finished:boolean):'3d'|'2d'{
 if(!canDraw3d())return '2d';
 let chosen:string|null=null;try{chosen=sessionStorage.getItem(RUN_VIEW_KEY);}catch{/* no stored choice */}
 if(chosen==='3d'||chosen==='2d')return chosen;
 // Reduced motion, the teacher demo (autoplay lives there), a finished investigation and
 // phone-height screens (too short for the walkway and its buttons) start on the classic screen.
 return reduced||demo||finished||matchMedia('(prefers-reduced-motion: reduce),(max-height: 499px)').matches?'2d':'3d';
}
// back: this visit is a side trip (S03 to fill a record for the design, S09 to fix a part after a failed test); the footer button returns instead of finishing.
type ActivityProps={screen:Screen;onFinish:()=>void;onConcept:()=>void;onNavigate:(s:Screen)=>void;onMessage:(s:string)=>void;back?:{label:string;go:()=>void;quiet?:boolean}};
export function Activity(props:ActivityProps){return <ExperimentPlaybackProvider><ActivityInner {...props}/></ExperimentPlaybackProvider>;}
function ActivityInner({screen,onFinish,onConcept,onNavigate,onMessage,back}:ActivityProps){
 const {save,demo}=useGame(),baseReady=canCompleteInvestigation(save,screen),ready=canComplete(save,screen);
 const guideId=useId(),[instruction,setInstruction]=useState<ActivityCue>({text:''});
 const [view,setView]=useState<'lab'|'challenge'|'build'>(()=>save.makerDrafts?.[screen]&&!save.deliveries?.[screen]?'build':'lab'),[challengeControls,setChallengeControls]=useState<ChallengeControls|null>(null);
 const [sampleView,setSampleView]=useState<'3d'|'2d'>(()=>screen==='S03'&&!back?firstSampleView(save.settings.reducedMotion,demo,canCompleteInvestigation(save,'S03')):'2d'),[runFailed,setRunFailed]=useState(false);
 function chooseSampleView(next:'3d'|'2d',failed=false){setSampleView(next);if(failed){setRunFailed(true);onMessage('3D 시험 길을 열지 못해서 기존 방식으로 이어 가요.');}else try{sessionStorage.setItem(RUN_VIEW_KEY,next);}catch{/* the choice just lasts for this visit */}}
 const runStage=screen==='S03'&&sampleView==='3d';
 // L1: a guess before the lab where the stage had none, then "my guess → what I saw" in the footer once the lab is done.
 const pre=prePredictions[screen],guess=pre&&save.predictions[preKey(screen)],guessFirst=!!pre&&!guess&&!baseReady&&!demo&&!back&&!save.completedScreens.includes(screen);
 const recap=pre&&guess?`내 예상 ‘${pre.options.find(([v])=>v===guess)?.[1]??''}’ → 해 보니 ${pre.seen}`:'';
 const hasMaker=makerOrders.some(o=>o.screen===screen);
 const done=save.challengeResults.filter(r=>r.id.startsWith(screen+'-')).length,total=challengesFor(screen).length;
 const makerDone=!!save.deliveries?.[screen],offersMaker=hasMaker&&!makerDone&&view==='lab'&&baseReady&&!ready;
 const canFinish=ready&&!(view==='challenge'&&(screen==='S06'&&challengeControls?.awaitingWrapUp||challengeControls?.replaying));
 const nextLabel=view==='build'?(makerDone?'새 의뢰 풀기':'제작 건너뛰기'):canFinish?'개념 보고 '+(screen==='S10'?'제작소 복구':Number(screen.slice(1))%2===0?'연구 기록 받기':'다음 활동'):offersMaker?'주문 제작 시작':view==='challenge'?challengeControls?.label??'의뢰를 살펴봐':baseReady?'새 의뢰 풀기':'탐구 진행 중';
 const returning=!!back&&view==='lab'&&baseReady;
 const nextDisabled=!returning&&(!baseReady||(view==='challenge'&&!canFinish&&!challengeControls?.enabled));
 const liquidLab=screen==='S06'&&(view==='lab'||!baseReady);
 const [makerCue,setMakerCue]=useState<ActivityCue>({text:''});
 const reportMaker=useCallback((text:string,focus?:string)=>setMakerCue({text,focus}),[]);
 // The footer says what to do next; the button beside it already carries its own name, so the cue never repeats it.
 const cue:ActivityCue=view==='build'
  ?(makerCue.text?makerCue:{text:'재료를 고르고 그림 아래 자리에 끼워 봐.',focus:'재료'})
  :view==='challenge'&&!canFinish&&!challengeControls?.enabled
   ?{text:challengeControls?.cue||'의뢰를 읽고 네 생각을 골라요.'}
   :returning&&instruction.text?instruction:baseReady?(view==='lab'&&!recap&&offersMaker?{text:`이제 알아낸 것으로 ${makerOrders.find(o=>o.screen===screen)!.name}의 부탁을 들어줄 차례야.`,focus:'부탁'}:{text:view==='lab'?recap:view==='challenge'&&canFinish?missions[Math.ceil(Number(screen.slice(1))/2)-1][2]:''}):instruction.text?instruction:{text:guidance(save,screen)[0]};
 function continueActivity(){if(returning){back.go();return;}if(view==='build')setView('challenge');else if(canFinish)onFinish();else if(offersMaker)setView('build');else if(view==='challenge')challengeControls?.action();else setView('challenge');}
 return <GuideContext.Provider value={setInstruction}>
  <div className="activity-toolbar"><nav className="learning-rail" aria-label="활동 순서"><button aria-label="1 직접 탐구" aria-current={view==='lab'?'step':undefined} onClick={()=>setView('lab')}><b>1</b><span className="rail-label">탐구 {baseReady?'✓':''}</span></button>{hasMaker&&<><span aria-hidden="true">→</span><button aria-label={`2 주문 제작${makerDone?' 완료':''}`} disabled={!baseReady} aria-current={view==='build'?'step':undefined} onClick={()=>setView('build')}><b>2</b><span className="rail-label">주문 제작 {makerDone?'✓':''}</span></button></>}<span aria-hidden="true">→</span><button aria-label={`${hasMaker?3:2} 새 의뢰 ${done}/${total}`} disabled={!baseReady} aria-current={view==='challenge'?'step':undefined} onClick={()=>setView('challenge')}><b>{hasMaker?3:2}</b><span className="rail-label">새 의뢰 {done===total?'✓':''}</span></button><span aria-hidden="true">→</span><button aria-label={`${hasMaker?4:3} ${CONCEPT_SECONDS}초 개념 보기`} disabled={demo?!baseReady:!ready} onClick={onConcept}><b>{hasMaker?4:3}</b><span className="rail-label">개념 보기</span></button></nav>{screen==='S03'&&view==='lab'&&!runStage&&!runFailed&&canDraw3d()&&<button type="button" className="run-view-switch" onClick={()=>chooseSampleView('3d')}>3D 시험 길로 하기</button>}{demo&&view==='lab'&&!runStage&&<PlaybackButton/>}</div>
  {view==='build'&&baseReady?<MakerMission screen={screen} onGuide={reportMaker}/>:view==='challenge'&&baseReady?<ChallengePanel screen={screen} onControlsChange={setChallengeControls}/>:guessFirst?<PreGuess screen={screen}/>:<Suspense fallback={<div className="loading">실험 도구를 준비하고 있어…</div>}>
   {screen==='S01'||screen==='S02'?<Umbrella screen={screen} onMessage={onMessage}/>:screen==='S03'?(runStage?<SampleRun onClassic={failed=>chooseSampleView('2d',failed)}/>:<Samples detour={!!back}/>):screen==='S04'?<Assignments onMessage={onMessage}/>:screen==='S05'?<Solid/>:screen==='S06'?<Liquid prediction={<Prediction id="S06"/>} onNext={baseReady?continueActivity:undefined}/>:screen==='S07'||screen==='S08'?<Air screen={screen}/>:<Invent screen={screen} onNavigate={onNavigate}/>}
  </Suspense>}
  <footer className={`activity-footer${liquidLab?' liquid-lab-footer':''}`}><Companion key={screen} screen={screen}/><span id={guideId} className="next-step" role="status"><GuideText {...cue}/></span>{!liquidLab&&<button className={`primary ${view==='build'&&!makerDone||returning&&back.quiet?'optional-action':''}`} hidden={nextDisabled} aria-describedby={guideId} data-next-action={(!nextDisabled&&(view==='build'?makerDone:!(returning&&back.quiet)))||undefined} data-cta={(!nextDisabled&&nextLabel==='새 의뢰 풀기')||undefined} disabled={nextDisabled} onClick={continueActivity}>{returning?back.label:nextLabel} <span aria-hidden="true">→</span></button>}</footer>
 </GuideContext.Provider>;
}
// 2026-11-21 그림 카드: 우산 재료 잇기의 천·금속·나무 카드 그림(scripts/prepare-picture-cards.mjs)
const materialCard:Record<string,string>={천:'/assets/generated/cards/material-cloth.webp',금속:'/assets/generated/cards/material-metal.webp',나무:'/assets/generated/cards/material-wood.webp'};
const observations={canopy:'얇고 부드러운 것이 넓게 펼쳐져 있어. 접히며 비를 가려 주는 부분이야.',frame:'가늘고 단단한 살이 천 아래를 받치고 있어. 중심 봉과 연결돼 있어.',handle:'나뭇결이 보이고 손으로 잡기 편하게 구부러져 있어.'};
function Umbrella({screen,onMessage}:{screen:'S01'|'S02';onMessage:(s:string)=>void}){
 const {save,dispatch}=useGame();const [part,setPart]=useState<UmbrellaPart>('canopy'),[placements,setPlacements]=useState<Record<string,string>>({});
 const [observedPart,setObservedPart]=useState<UmbrellaPart|null>(null),[miss,setMiss]=useState('');
 const done=screen==='S01'?save.checkpoints.inspected:save.checkpoints.matched;
 const answerFor={canopy:'천',frame:'금속',handle:'나무'} as const;
 useActivityGuide(screen==='S01'?(done.length===3?'세 부분을 모두 기록했어요!':observedPart===part&&done.includes(part)?'다른 부품 번호를 눌러 관찰해요.':'우산에서 관찰할 부품 번호를 눌러요.'):done.length===3?'세 부품에 재료를 모두 연결했어요!':'재료 카드를 점선 우산의 알맞은 부분에 끌어다 놓아요.',screen==='S01'?'부품 번호':'재료 카드');
 useExperimentPlayback({label:screen==='S01'?'부품 차례로 관찰':'',enabled:screen==='S01',run:async flow=>{for(const p of ['canopy','frame','handle'] as UmbrellaPart[]){if(flow.isStopped())return;setPart(p);setObservedPart(p);await flow.wait(save.settings.reducedMotion?450:1100);if(!flow.isStopped())dispatch({type:'inspect',part:p});}}});
 function observe(p:UmbrellaPart){setPart(p);setObservedPart(p);if(screen==='S01'&&!done.includes(p)){dispatch({type:'inspect',part:p});playSound('record');}}
 // The part's own observation from activity 1 is the evidence, so placing a card checks it right away.
 function place(m:string,p:UmbrellaPart){setPart(p);setObservedPart(p);setPlacements(v=>({...v,[p]:m}));if(m!==answerFor[p]){setMiss(p);onMessage(`${partNames[p]}의 관찰 기록을 다시 읽어 봐요. 「${observations[p].split('.')[0]}」와 어울리는 재료일까요?`);playSound('retry');return;}setMiss('');dispatch({type:'match',part:p,material:m,evidence:p});onMessage(`${partNames[p]} = ${m}! 관찰한 모습과 재료를 연결했어요.`);playSound('success');}
 return <div className={`activity-grid umbrella-stage ${screen==='S02'?'material-placement-stage':''}`}><div className="workspace">{screen==='S01'&&<ObjectViewport kind="umbrella" selected={observedPart!==part?'':part} onSelect={p=>observe(p as UmbrellaPart)} exploded={0} next={(['canopy','frame','handle'] as UmbrellaPart[]).find(p=>!done.includes(p))}/>}{screen==='S02'&&<div className="umbrella-assembly"><DragBoard guide variant="cards" label="재료 카드를 점선 우산의 알맞은 부분에 끌어다 놓아요" renderTargets={({picked,place:put})=><UmbrellaBlueprint done={done} miss={miss} picked={picked} onPlace={p=>put(p)} onLook={p=>{setPart(p);setObservedPart(p);}}/>} tokens={['천','금속','나무'].map(m=>({id:m,label:m,image:materialCard[m],placed:(['canopy','frame','handle'] as UmbrellaPart[]).some(p=>done.includes(p)&&answerFor[p]===m)}))} slots={(['canopy','frame','handle'] as UmbrellaPart[]).map(p=>{const m=done.includes(p)?answerFor[p]:placements[p];return {id:p,label:partNames[p],detail:done.includes(p)?'연결 ✓':miss===p?'다시 생각해 봐':undefined,filled:m,images:m&&materialCard[m]?[materialCard[m]]:undefined};})} onPlace={(m,p)=>place(m,p as UmbrellaPart)}/></div>}</div><div className="tools">
 <Panel title={screen==='S01'?'우산 부분 관찰':'재료를 고른 까닭'}><div className="compact-panel-top"><span className="stage-count">{done.length}/3 {screen==='S01'?'기록':'연결'}</span><Info label={screen==='S01'?'관찰 도움말':'관찰·확대'} title={`${partNames[part]} 관찰`}><p>{observations[part]}</p><p>이 우산에 쓰인 재료를 조사해. 겉모습만으로 모든 제품의 재료를 확정할 수는 없어.</p></Info></div>
 <ol className="part-notebook">{(['canopy','frame','handle'] as UmbrellaPart[]).map((p,i)=>{const recorded=done.includes(p),seen=screen==='S02'||recorded,placed=placements[p];return <li key={p} className={`part-observation-card ${recorded?'is-recorded':screen==='S01'?'is-empty':''} ${p===part&&observedPart===p?'is-current':''}`}><i className={`part-texture part-texture-${p}`} aria-hidden="true"/><div><h4>{i+1}. {partNames[p]}{screen==='S02'&&<b className="part-link">{recorded?`→ ${answerFor[p]} ✓`:placed?`→ ${placed}?`:'→ ?'}</b>}</h4>{seen&&<p>{observations[p]}</p>}</div>{recorded&&screen==='S01'&&<span className="record-stamp" aria-hidden="true">✓</span>}</li>;})}</ol>
 </Panel></div></div>;
}
function SampleRun({onClassic}:{onClassic:(failed?:boolean)=>void}){
 const [cue,setCue]=useState<ActivityCue>({text:''});
 useActivityGuide(cue.text,cue.focus);
 const report=useCallback((text:string,focus?:string)=>setCue({text,focus}),[]);
 return <div className="activity-grid samples-stage run-stage-grid"><SampleRunStage onGuide={report} onClassic={onClassic}/></div>;
}
function PreGuess({screen}:{screen:Screen}){
 const {dispatch}=useGame();const q=prePredictions[screen]!;
 useActivityGuide('해 보기 전에 내 예상을 먼저 골라요.','내 예상');
 return <div className="activity-grid pre-guess-stage"><section className="tool-panel prediction-inline pre-guess" data-next-action="true" aria-labelledby="pre-guess-title"><p className="pre-guess-kicker">해 보기 전에 예상해 봐요</p><h3 id="pre-guess-title">{q.question}</h3><div className="stack">{q.options.map(([value,label])=><Choice key={value} selected={false} onClick={()=>dispatch({type:'prediction',key:preKey(screen),value})}>{label}</Choice>)}</div><p className="pre-guess-note">맞히지 않아도 괜찮아요. 직접 해 보고 견주어 봐요.</p></section></div>;
}
const predictionText={S05:{question:'다른 용기에 넣으면 나무토막의 모양은?',options:[['same','모양과 크기가 그대로일 것 같아'],['change','용기에 맞춰 달라질 것 같아']]},S06:{question:'다른 용기로 옮기면 물의 모양과 양은?',options:[['same','모양은 달라지고 양은 같을 것 같아'],['change','모양과 양이 모두 달라질 것 같아']]}} as const;
function Prediction({id}:{id:'S05'|'S06'}){
 const {save,dispatch}=useGame();const [open,setOpen]=useState(false);const q=predictionText[id];
 // The first prediction is answered in place so the lab never waits behind a dialog.
 if(!save.predictions[id])return <section className="tool-panel prediction-inline" data-next-action="true"><h3>{q.question}</h3><div className="stack">{q.options.map(([value,label])=><Choice key={value} selected={false} onClick={()=>dispatch({type:'prediction',key:id,value})}>{label}</Choice>)}</div></section>;
 const label=(v?:string)=>({S05:{same:'그대로',change:'용기 따라 바뀜'},S06:{same:'양은 같음',change:'양도 바뀜'}} as Record<string,Record<string,string>>)[id][v??'']??'';
 return <><button className="prediction-launch recorded" aria-label={`내 예상 기록 다시 보기: ${label(save.predictions[id])}`} onClick={()=>setOpen(true)}><span className="prediction-summary">예상 보기</span><span aria-hidden="true">↗</span></button>{open&&<Modal title="내 예상" className="stage-detail-modal" onClose={()=>setOpen(false)}><h2>{q.question}</h2><div className="stack">{q.options.map(([value,label])=><Choice key={value} selected={save.predictions[id]===value} onClick={()=>{dispatch({type:'prediction',key:id,value});setOpen(false);}}>{label}</Choice>)}</div><p className="prediction-history"><strong>처음 예상: </strong>{save.initialPredictions[id]?label(save.initialPredictions[id]):'처음 예상 기록이 남아 있지 않아요'}{save.initialPredictions[id]&&save.initialPredictions[id]!==save.predictions[id]?' · 지금은 생각이 바뀌었어. 관찰 결과와 비교해 보자.':''}</p><button className="secondary full" onClick={()=>setOpen(false)}>탐구로 돌아가기</button></Modal>}</>;
}
function Solid(){
 const {save,dispatch}=useGame();const [container,setContainer]=useState(save.checkpoints.solid.at(-1)??-1);
 const solidMoved=save.checkpoints.solid.length===3,solidWrong=save.predictions.solidConclusion==='change';
 useActivityGuide(!save.predictions.S05?'먼저 예상을 골라요.':!solidMoved?'아직 안 가 본 용기를 눌러 토막을 옮겨요.':solidWrong?'처음 점선과 옮긴 토막을 다시 맞춰 봐요.':'토막의 모양과 크기를 비교해 설명을 골라요.',!save.predictions.S05?'예상':!solidMoved?'용기':solidWrong?'처음 점선':'모양과 크기');
 function move(i:number){if(!save.predictions.S05)return;setContainer(i);dispatch({type:'solid',container:i});}
 useExperimentPlayback({label:'세 용기로 옮기기',enabled:!!save.predictions.S05,run:async flow=>{for(const i of [0,1,2]){if(flow.isStopped())return;move(i);playSound('drop');await flow.wait(save.settings.reducedMotion?350:750);}}});
 return <div className="activity-grid solid-stage"><div className="workspace"><SolidLab container={container} visited={save.checkpoints.solid} enabled={!!save.predictions.S05} onMove={move}/></div><div className="tools"><Prediction id="S05"/>{!save.predictions.S05?null:save.checkpoints.solid.length===3?<Panel title="옮기기 전과 후를 비교해"><div className="stage-conclusion-options" data-next-action={save.predictions.solidConclusion!=='same'||undefined}><Choice selected={save.predictions.solidConclusion==='same'} onClick={()=>dispatch({type:'prediction',key:'solidConclusion',value:'same'})}>나무토막의 모양과 크기는 그대로야.</Choice><Choice selected={save.predictions.solidConclusion==='change'} wrong onClick={()=>dispatch({type:'prediction',key:'solidConclusion',value:'change'})}>용기 모양대로 나무토막이 변했어.</Choice></div>{save.predictions.solidConclusion==='same'&&<p className="sample-feedback success" role="status">세 용기 모두에서 토막이 점선에 꼭 맞았어요. 모양도 크기도 그대로였어요.</p>}</Panel>:<Panel title={`세 용기로 옮겨 보기 · ${save.checkpoints.solid.length}/3`}><div className="mini-progress" aria-hidden="true">{['처음 컵','넓은 용기','길쭉한 용기'].map((n,i)=><span key={n} className={save.checkpoints.solid.includes(i)?'done':''}>{n} {save.checkpoints.solid.includes(i)?'✓':'○'}</span>)}</div></Panel>}</div></div>;
}
function Air({screen}:{screen:'S07'|'S08'}){
 const {save,dispatch}=useGame();const [dry,setDry]=useState(!!save.checkpoints.closed),[down,setDown]=useState(!!save.checkpoints.closed),[vent,setVent]=useState(screen==='S08'&&!!save.checkpoints.open),[show,setShow]=useState(false),[observed,setObserved]=useState(false),[bag,setBag]=useState(false),[pumps,setPumps]=useState(save.checkpoints.inflated?3:0),[retesting,setRetesting]=useState(false);
 // S07: the learner's guess before the cup goes down, and what they say they saw after (screen state only; the save keeps the trial).
 // A step changes what sits under the finger (the panel shrinks and the retry button moves up). A second tap right after a step is a double tap, not a choice.
 const steppedAt=useRef(0),step=()=>{steppedAt.current=performance.now();},doubleTap=()=>performance.now()-steppedAt.current<450;
 const [tissueGuess,setTissueGuess]=useState<'wet'|'dry'|null>(null),[tissueSeen,setTissueSeen]=useState<'wet'|null>(null);const recordedS07=screen==='S07'&&!!save.checkpoints.closed&&!retesting;
 useEffect(()=>{setObserved(false);if(!down)return;const t=setTimeout(()=>setObserved(true),save.settings.reducedMotion?200:900);return()=>clearTimeout(t);},[down,vent,save.settings.reducedMotion]);
 useEffect(()=>{if(!observed||!down)return;if(screen==='S08'&&vent&&save.checkpoints.closed&&!save.checkpoints.open){dispatch({type:'air',open:true});playSound('record');}},[observed,down,vent,screen]);
 function sawTissue(answer:'dry'|'wet'){if(doubleTap())return;step();if(answer==='wet'){setTissueSeen('wet');playSound('retry');return;}setTissueSeen(null);setRetesting(false);if(!save.checkpoints.closed)dispatch({type:'air',open:false});playSound('record');}
 const [airGuess,setAirGuess]=useState<'depth'|null>(null),compared=save.checkpoints.airCompared&&!retesting,compareReady=vent&&observed&&comparableAir(save.checkpoints.closed,save.checkpoints.open);
 function repeat(){if(doubleTap())return;setRetesting(true);setDry(screen==='S08');setDown(screen==='S08');setVent(false);setShow(false);setObserved(false);setBag(false);setPumps(0);setAirGuess(null);setTissueGuess(null);setTissueSeen(null);}
 useActivityGuide(screen==='S07'?(!dry?'컵 안쪽의 휴지를 먼저 확인해요.':!down&&!tissueGuess&&!recordedS07?'휴지가 어떻게 될지 예상을 골라요.':!down?'컵을 아래로 끌어 물에 넣어요.':!observed?'컵 안쪽 위의 휴지를 살펴봐요.':tissueSeen?'컵 안쪽 위의 휴지와 물이 올라온 높이를 다시 봐요.':'휴지가 어떻게 됐는지 보고 골라요.'):!vent?'「배출구 열기」를 누르고 기포를 살펴봐요.':!save.checkpoints.open?'기포와 물높이를 살펴봐요.':!compared?(airGuess?'두 컵의 깊이가 같은지 물 표면과 비교해요.':'기포와 물높이를 보고 까닭을 골라요.'):'그림 속 펌프 손잡이를 꾹 눌러 주머니 모양을 살펴봐요.',screen==='S07'?(!dry?'마른 휴지':!down&&!tissueGuess&&!recordedS07?'예상':!down?'컵을 물속에 넣기':'휴지'):!vent?'배출구 열기':!compared?(airGuess?'깊이':'물높이'):'주머니 모양');
 function lower(){if(screen==='S08'||dry&&(tissueGuess||recordedS07)){step();setDown(true);playSound('air');}}
 function open(){step();setDown(true);setVent(true);playSound('air');}
 // 비교를 마치면 바로 펌프 그림으로 넘어가 그림 속 손잡이를 누르게 한다(「컵 다시 비교」로 되돌아갈 수 있다).
 useEffect(()=>{if(screen==='S08'&&compared)setBag(true);},[compared,screen]);
 function pump(){step();setBag(true);const n=Math.min(3,pumps+1);setPumps(n);playSound('air');if(n===3)dispatch({type:'inflate'});}
 useExperimentPlayback({label:screen==='S07'?'휴지와 공기 관찰':compared?'공기 주머니 부풀리기':'배출구 열어 관찰',enabled:screen==='S07'||!save.checkpoints.open||compared||retesting,run:async flow=>{if(screen==='S07'){setDry(true);await flow.wait(350);setDown(true);playSound('air');await flow.wait(save.settings.reducedMotion?350:1000);if(!flow.isStopped())dispatch({type:'air',open:false});}else if(compared){const start=save.checkpoints.inflated?0:pumps;setBag(true);setPumps(start);for(let n=start+1;n<=3;n++){await flow.wait(450);if(flow.isStopped())return;setPumps(n);playSound('air');if(n===3)dispatch({type:'inflate'});}}else{setDown(true);setVent(true);playSound('air');await flow.wait(save.settings.reducedMotion?350:1000);if(!flow.isStopped())dispatch({type:'air',open:true});}}});
 return <div className="activity-grid air-stage"><div className="workspace">{bag?<><ExperimentCanvas kind="bag" inflated={pumps>=3} pumps={pumps} reduced={save.settings.reducedMotion} onAction={pumps<3?pump:undefined}/><div className="pump-meter"><span style={{width:`${pumps/3*100}%`}}/></div></>:<AirLab down={down} vent={vent} show={show} enabled={screen==='S08'||dry&&(!!tissueGuess||recordedS07)} hold={dry?'먼저 휴지가 어떻게 될지 예상해요.':undefined} onLower={lower} onVent={screen==='S08'?open:undefined}/>}
 <div className="tab-row">{(screen==='S08'||down&&(save.completedScreens.includes('S07')||save.challengeResults.some(r=>r.id==='S07-a')))&&<button aria-pressed={show} onClick={()=>setShow(!show)}>공기 위치 {show?'표시 끄기':'표시 켜기'}</button>}{screen==='S08'&&compared&&<button aria-pressed={bag} onClick={()=>setBag(!bag)}>{bag?'컵 다시 비교':'공기 주머니 보기'}</button>}</div></div><div className="tools">
 {screen==='S07'?<Panel title={!dry?'빈 컵 속에는 무엇이 있을까?':!down&&!tissueGuess&&!recordedS07?'컵을 물속에 넣으면 휴지는?':down&&observed&&!recordedS07?'휴지는 어떻게 됐나요?':'빈 컵 속에는 무엇이 있을까?'}>
 {!dry?<div className="stage-action-pair"><button className="primary full" data-next-action="true" onClick={()=>{step();setDry(true);playSound('select');}}>마른 휴지 먼저 확인</button></div>
 :!down&&!tissueGuess&&!recordedS07?<div className="stage-conclusion-options" data-next-action="true"><Choice selected={false} onClick={()=>{if(doubleTap())return;step();setTissueGuess('wet');}}>물에 젖을 것 같아</Choice><Choice selected={false} onClick={()=>{if(doubleTap())return;step();setTissueGuess('dry');}}>안 젖을 것 같아</Choice></div>
 :!down?<div className="stage-action-pair"><button className="primary full" data-next-action="true" onClick={()=>{if(!doubleTap())lower();}}>컵을 물속에 넣기</button></div>
 :observed&&!recordedS07?<><div className="stage-conclusion-options" data-next-action="true"><Choice selected={false} onClick={()=>sawTissue('dry')}>마른 채 그대로야</Choice><Choice selected={tissueSeen==='wet'} wrong onClick={()=>sawTissue('wet')}>물에 젖었어</Choice></div>{tissueSeen&&<p className="sample-feedback retry" role="status">컵 안쪽 위의 휴지를 다시 봐요. 물이 어디까지 올라왔나요?</p>}</>
 :recordedS07&&<div className="evidence-card"><small>관찰 기록 ✓</small><p>컵을 물속에 넣었는데 휴지는 마른 채였어요. 물은 컵 입구 쪽에만 조금 들어왔고, 위쪽 자리까지는 올라오지 못했어요.</p><p>{tissueGuess==='wet'?'젖을 거라고 예상했는데 달랐어요. ':''}왜 그랬을까요? 새 의뢰에서 까닭을 찾아봐요.</p></div>}</Panel>:compared?<><div className="compact-panel-top"><span className="stage-count">컵 비교 ✓</span><Info label="비교 기록 보기"><p>같은 컵과 깊이에서 배출구만 달리했어요. 닫히면 공기가 남아 휴지가 마르고, 열리면 공기가 나가고 물이 들어와 휴지가 젖어요. 물이 들어온 자리는 원래 공기가 차지하고 있었어요.</p></Info></div><Panel title="공기를 넣으면 어떻게 될까?"><button className="secondary full" disabled={pumps===3} onClick={pump}>{pumps===3?'공기 주머니 완성 ✓':`펌프를 세 번 눌러 봐 · ${pumps}/3`}</button>{pumps===3&&<p className="sample-feedback success" role="status">공기를 넣을수록 납작하던 주머니가 부풀었어요.</p>}</Panel></>:<Panel title={compareReady?'물이 더 들어온 까닭은?':'배출구 열고 관찰'}>{!vent?<button className="primary full" data-next-action="true" onClick={open}>같은 깊이에서 배출구 열기</button>:!compareReady&&<span className="stage-count">같은 깊이 · 배출구 열림 ✓</span>}{compareReady&&<div className="stage-conclusion-options" data-next-action="true"><Choice selected={false} onClick={()=>{step();dispatch({type:'airCompare'});setRetesting(false);}}>공기가 빠져나간 자리에 물이 들어왔어요</Choice><Choice selected={airGuess==='depth'} wrong onClick={()=>setAirGuess('depth')}>컵을 더 깊게 넣었어요</Choice></div>}</Panel>}
 <button className="secondary full air-retry" onClick={repeat}>같은 조건으로 다시 실험하기</button>{retesting&&!vent&&<p className="small-note air-reset" role="status">{screen==='S08'?'시작 조건: 같은 컵 · 같은 깊이 · 입구 아래 · 배출구 닫힘 · 마른 휴지':'시작 조건: 컵은 물 밖 · 배출구 닫힘 · 마른 휴지부터 확인해요'}</p>}
 </div></div>;
}
const testGestures:Record<Test,{gesture:Gesture;icon:string;label:string;hint:string}>={
 rain:{gesture:'hold',icon:'🚿',label:'물뿌리개 꾹 누르기',hint:'같은 양의 물을 뿌려요'},
 light:{gesture:'swipe',icon:'💡',label:'손전등 스위치 밀기',hint:'끝까지 밀어 빛을 켜요'},
 impact:{gesture:'hold',icon:'⬇',label:'누름판 꾹 누르기',hint:'같은 힘으로 모서리를 눌러요'},
};
function Invent({screen,onNavigate}:{screen:'S09'|'S10';onNavigate:(s:Screen)=>void}){
 const {save,dispatch}=useGame();const [selected,setSelected]=useState<string>(()=>{const failed=currentResults(save).find(r=>!r.pass);return failed?({rain:'body',light:'window',impact:'bumper'} as const)[failed.testId]:'body';}),[active,setActive]=useState<Test|null>(null),[chosenTest,setChosenTest]=useState<Test|null>(null);const part=parts.includes(selected as Part)?selected as Part:null;
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
 function run(testId:Test){if(active)return;playSound('experiment');setActive(testId);setSelected(testId==='rain'?'body':testId==='light'?'window':'bumper');const revision=save.design.revision,attemptId=save.design.attemptId;timer.current=setTimeout(()=>{dispatch({type:'test',testId,revision,attemptId});playSound(evaluateTest(save,testId).pass?'success':'retry');setActive(null);setChosenTest(null);},save.settings.reducedMotion?250:1200);}
 const results=currentResults(save);
 const evidenceFor=(p:Part)=>requiredLinks[p].map(experiment=>({experiment,observation:save.observations.find(o=>o.sampleId===save.design.parts[p].sampleId&&o.experiment===experiment)}));
 const selectedEvidence=part?evidenceFor(part):[];
 const hasRequiredEvidence=!!part&&selectedEvidence.every(({observation})=>!!observation);
 const nextPart=parts.find(p=>!save.design.needs.includes(p)||!linkedCorrectly(save,p)),failedTest=results.find(r=>!r.pass),untested=tests.find(t=>!results.some(r=>r.testId===t));
 const failedPart=failedTest?({rain:'body',light:'window',impact:'bumper'} as const)[failedTest.testId]:null;
 const currentTest=chosenTest??failedTest?.testId??untested??'rain';
 const testFocus=active?({rain:'물방울',light:'창 안의 표시',impact:'눌린 보호대'}[active]):'';
 const displayDesign=screen==='S09'?{...save.design,parts:{...save.design.parts}}:save.design;
 if(screen==='S09'){
  for(const p of parts){
   if(!save.design.needs.includes(p))displayDesign.parts[p]={...save.design.parts[p],sampleId:''};
  }
 }
 // Placing a card is the design decision: the part is marked as needed and the student's own records are attached.
 function place(p:Part,m:string){setSelected(p);dispatch({type:'material',part:p,sampleId:m});dispatch({type:'need',part:p,enabled:true});for(const e of requiredLinks[p]){const o=save.observations.find(o=>o.sampleId===m&&o.experiment===e);if(o)dispatch({type:'link',part:p,id:o.id,enabled:true});}playSound(requiredLinks[p].every(e=>save.observations.some(o=>o.sampleId===m&&o.experiment===e))?'success':'retry');}
 useActivityGuide(screen==='S09'?(nextPart?(part&&save.design.needs.includes(part)&&!hasRequiredEvidence?'이 재료는 근거 기록이 부족해요. 다른 재료를 놓거나 시험실에서 기록을 더 모아요.':`「${partNames[nextPart]}」 칸에 필요한 성질을 읽고 재료 카드를 놓아요.`):'세 부품의 재료와 근거가 모두 정해졌어요!'):active?`${testFocus}의 변화를 살펴봐요.`:!designReady(save)?'「재료·근거 수정하기」에서 설계를 마쳐요.':failedTest?`${failedTest.feedback} 「재료·근거 수정하기」로 고쳐요.`:untested?`「${testGestures[currentTest].label}」로 ${testNames[currentTest]}을 해요.`:'현재 설계의 시험 결과를 살펴봐요.',screen==='S09'?(nextPart?partNames[nextPart]:'근거'):active?testFocus:!designReady(save)?'재료·근거 수정하기':failedTest?'결과':untested?testNames[untested]:'시험 결과');
 useExperimentPlayback({label:screen==='S10'?'세 가지 시험 재생':'',enabled:screen==='S10'&&!active&&designReady(save),run:async flow=>{try{for(const t of tests){if(flow.isStopped())return;setSelected(t==='rain'?'body':t==='light'?'window':'bumper');setActive(t);playSound('experiment');await flow.wait(save.settings.reducedMotion?250:1200);if(flow.isStopped())return;dispatch({type:'test',testId:t,revision:save.design.revision,attemptId:save.design.attemptId});playSound(evaluateTest(save,t).pass?'success':'retry');setActive(null);await flow.wait(200);}}finally{setActive(null);}}});
 return <div className={`activity-grid invention-stage ${screen==='S09'?'material-placement-stage':''}`}><div className="workspace"><ObjectViewport kind="box" selected={selected} onSelect={setSelected} design={displayDesign} effect={active??undefined}/>{screen==='S09'&&<DragBoard label="재료 카드를 끌어 부품 칸에 놓아요 (눌러서 옮겨도 돼요)" tokens={materials.map(m=>({id:m.id,label:shortNames[m.id],color:sampleColors[m.id],image:`/assets/generated/materials/${m.id}.webp`}))} slots={parts.map(p=>({id:p,label:partNames[p],next:p===nextPart&&!(part&&save.design.needs.includes(part)&&!hasRequiredEvidence),detail:needText[p],filled:save.design.needs.includes(p)?shortNames[save.design.parts[p].sampleId]+(linkedCorrectly(save,p)?' · 기록 있음':' · 기록 부족'):undefined}))} onPlace={(m,p)=>place(p as Part,m)}/>}</div><div className="tools">
 {screen==='S09'?<Panel title={part?`${partNames[part]} 설계`:`${partNames[selected as keyof typeof partNames]} 안내`}>
 {part?<>{failedTest&&failedPart===part&&<p className="sample-feedback retry" role="status">{failedTest.feedback} 이 부품의 재료를 다시 골라요.</p>}<div className="selected-material">{save.design.needs.includes(part)?<><MaterialThumb id={save.design.parts[part].sampleId}/>재료 <b>{shortNames[save.design.parts[part].sampleId]}</b></>:<b>아직 재료를 놓지 않았어요</b>}<span>{parts.filter(p=>save.design.needs.includes(p)&&linkedCorrectly(save,p)).length}/3</span></div><div className="evidence-card need"><small>필요한 성질</small><p>{needText[part]}</p></div>{save.design.needs.includes(part)&&<div className="design-evidence-pair">{selectedEvidence.map(({experiment,observation})=>observation?<div key={experiment} className="evidence-card linked"><small>{experimentNames[experiment]} 기록 ✓</small><p>{observation.result}</p></div>:<p key={experiment} className="evidence-card missing">{experimentNames[experiment]} 기록이 없어요.</p>)}</div>}{save.design.needs.includes(part)&&!hasRequiredEvidence&&<button className="stage-info-button" data-next-action="true" onClick={()=>onNavigate('S03')}>시험실에서 근거 더 모으기 ↗</button>}</>:<p>{selected==='lid'?'뚜껑 재료는 몸체와 함께 바뀌어. 몸체를 선택해서 바꿔 봐.':'이번 의뢰에서는 손잡이 재료를 바꾸지 않아.'}</p>}
 </Panel>:<><div className="compact-panel-top"><span className="stage-count">지금 설계 · {results.filter(r=>r.pass).length}/3 통과</span><Info label="시험 도움말"><p>{keyConcepts.S10.observe} 재료를 바꾸면 고친 모형으로 다시 시험해요.</p></Info></div><Panel title="세 가지 모형 시험"><div className="compact-test-list">{tests.map(t=>{const r=results.find(r=>r.testId===t);return <div className={`compact-test-row ${r?r.pass?'pass':'retry':''}`} key={t}><button aria-label={testNames[t]} aria-pressed={currentTest===t} disabled={!!active||!designReady(save)} onClick={()=>{setChosenTest(t);setSelected(t==='rain'?'body':t==='light'?'window':'bumper');}}><span className="test-name-long">{testNames[t]}</span><span className="test-name-short">{t==='rain'?'비 시험':t==='light'?'빛 시험':'누르기 시험'}</span><span className="test-state">{active===t?'시험 중…':r?r.pass?'통과 ✓':'다시 시험':currentTest===t?'준비':'고르기'}</span></button>{r&&<Info next={!active&&failedTest?.testId===t} label="결과" title={testNames[t]}><p>{r.feedback}</p></Info>}</div>;})}</div>{designReady(save)&&!active&&<GestureButton className="test-gesture" next={!failedTest&&!!untested} gesture={testGestures[currentTest].gesture} icon={testGestures[currentTest].icon} label={testGestures[currentTest].label} hint={`${testNames[currentTest]} · ${testGestures[currentTest].hint}`} onDone={()=>run(currentTest)}/>}<button className="secondary full test-simple-run" disabled={!!active||!designReady(save)} onClick={()=>run(currentTest)}>시험하기</button></Panel><button className={`${failedTest||!designReady(save)?'primary':'secondary'} full revision-button`} data-next-action={(!designReady(save)||!!failedTest)&&!active||undefined} disabled={!!active} onClick={()=>onNavigate('S09')}>재료·근거 수정하기</button></>}
 </div></div>;
}
