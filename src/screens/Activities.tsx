import {MakerMission} from '../components/MakerMission';
import {CarryMission} from '../components/CarryMission';
import {CannonBuild,CannonUse} from '../components/WaterCannon';
import {makerOrders} from '../domain/maker';
import {CONCEPT_SECONDS} from '../domain/concepts';
import {useCallback,Suspense,useId,useState,useEffect,useRef} from 'react';
import {useGame} from '../state/GameContext';
import {partNames,canComplete,canCompleteInvestigation,comparableAir,type Screen,type UmbrellaPart} from '../domain/model';
import {ChallengePanel,type ChallengeControls,type ChallengeMemory} from '../components/ChallengePanel';
import {challengesFor,shuffled} from '../domain/challenges';
import {prePredictions,preKey} from '../domain/prePredictions';
import {Companion} from '../components/Companion';
import {DragBoard} from '../components/DragBoard';
import {SolidLab,AirLab} from '../components/MatterLab';
import {Modal} from '../components/Modal';
import {ExperimentPlaybackProvider,PlaybackButton,useExperimentPlayback} from '../components/ExperimentPlayback';
import {guidance} from '../domain/guidance';
import {playSound} from '../services/audio';
import {Panel,Choice,Info,ObjectMatter,type ActivityCue,GuideContext,useActivityGuide,GuideText,ExperimentCanvas} from './activity-kit';
import {Samples,Assignments} from './PropertyActivities';
import {UmbrellaBlueprint} from './UmbrellaBlueprint';
import {Liquid} from './LiquidActivities';
import ObjectViewport,{preloadObjectModel} from '../game/ObjectViewport';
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
// back: this visit is a side trip (S03 opened while the design still lacks a record); the footer button returns instead of finishing.
type ActivityProps={screen:Screen;onFinish:()=>void;onConcept:()=>void;onMessage:(s:string)=>void;back?:{label:string;go:()=>void;quiet?:boolean}};
export function Activity(props:ActivityProps){return <ExperimentPlaybackProvider><ActivityInner {...props}/></ExperimentPlaybackProvider>;}
function ActivityInner({screen,onFinish,onConcept,onMessage,back}:ActivityProps){
 const {save,demo}=useGame(),baseReady=canCompleteInvestigation(save,screen),ready=canComplete(save,screen);
 const guideId=useId(),[instruction,setInstruction]=useState<ActivityCue>({text:''});
 const [view,setView]=useState<'lab'|'challenge'|'build'>(()=>save.makerDrafts?.[screen]&&!save.deliveries?.[screen]?'build':'lab'),[challengeControls,setChallengeControls]=useState<ChallengeControls|null>(null);
 // 새 의뢰를 틀리면 「1 탐구」를 다시 열 때까지 그 의뢰가 닫힌다(화면 상태만, 저장하지 않음). 틀린 횟수는 탐구를 다녀와도 이어진다.
 const [shut,setShut]=useState(false),[relooked,setRelooked]=useState(false),challengeMemory=useRef<ChallengeMemory>({});
 useEffect(()=>{if(view!=='lab')setRelooked(false);},[view]);
 function openLab(){setView('lab');setRelooked(r=>r||shut);setShut(false);}
 const [sampleView,setSampleView]=useState<'3d'|'2d'>(()=>screen==='S03'&&!back?firstSampleView(save.settings.reducedMotion,demo,canCompleteInvestigation(save,'S03')):'2d'),[runTry,setRunTry]=useState(0);
 // 3D가 열리지 않으면(그림을 못 받았거나 그리기 장치를 잠깐 잃었을 때) 한 번은 조용히 다시 열어 보고, 그래도 안 되면 기존 방식으로 간다.
 // 그 뒤에도 「3D 시험 길로 하기」 단추는 남겨 둔다(2026-12-12: 한 번 실패하면 그 방문 내내 2D만 나왔다).
 function chooseSampleView(next:'3d'|'2d',failed=false){if(failed&&runTry<1){setRunTry(1);return;}setSampleView(next);if(failed)onMessage('3D 시험 길을 열지 못해서 기존 방식으로 이어 가요.');else try{sessionStorage.setItem(RUN_VIEW_KEY,next);}catch{/* the choice just lasts for this visit */}}
 const runStage=screen==='S03'&&sampleView==='3d';
 // 미리 생각 단계부터 3D 코드와 모형·그림을 받아 둔다. 그러지 않으면 탐구가 열린 뒤에야 받기 시작해 한동안 2D 그림이나 빈 길만 보인다.
 useEffect(()=>{if(screen==='S01'||screen==='S02')preloadObjectModel('umbrella');else if(screen==='S04')preloadObjectModel('box');else if(runStage)void import('../game/run-stage/engine').then(engine=>engine.warmRunStage(),()=>{/* 길을 열 때 다시 받는다 */});},[screen,runStage]);
 // L1: a guess before the lab where the stage had none, then "my guess → what I saw" in the footer once the lab is done.
 const pre=prePredictions[screen],guess=pre&&save.predictions[preKey(screen)],guessFirst=!!pre&&!guess&&!baseReady&&!demo&&!back&&!save.completedScreens.includes(screen);
 const recap=pre&&guess?`내 예상 ‘${pre.options.find(([v])=>v===guess)?.[1]??''}’ → ${pre.seen}`:'';
 const hasMaker=makerOrders.some(o=>o.screen===screen);
 const done=save.challengeResults.filter(r=>r.id.startsWith(screen+'-')).length,total=challengesFor(screen).length;
 const makerDone=!!save.deliveries?.[screen],offersMaker=hasMaker&&!makerDone&&view==='lab'&&baseReady&&!ready&&!relooked;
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
   ?(shut?{text:'위쪽 「1 탐구」를 눌러 다시 보고 와요.',focus:'1 탐구'}:{text:challengeControls?.cue??'의뢰를 읽고 네 생각을 골라요.'})
   :returning&&instruction.text?instruction:baseReady?(view==='lab'&&!recap&&offersMaker?{text:`${makerOrders.find(o=>o.screen===screen)!.name}의 부탁을 들어 줘!`,focus:'부탁'}:{text:view==='lab'?recap:''}):instruction.text?instruction:{text:guidance(save,screen)[0]};
 function continueActivity(){if(returning){back.go();return;}if(view==='build')setView('challenge');else if(canFinish)onFinish();else if(offersMaker)setView('build');else if(view==='challenge')challengeControls?.action();else setView('challenge');}
 // 연타(2026-12-22): 아래 단추 「주문 제작 시작」을 누르면 같은 자리의 단추가 「제작 건너뛰기」로 바뀐다. 아래 단추를 바로 한 번 더 누른 것으로는 제작을 건너뛰지 않는다.
 const footerAt=useRef(0);
 function footerPress(){const now=performance.now(),again=now-footerAt.current<450;footerAt.current=now;if(!(again&&view==='build'))continueActivity();}
 return <GuideContext.Provider value={setInstruction}>
  <div className="activity-toolbar"><nav className="learning-rail" aria-label="활동 순서"><button aria-label="1 직접 탐구" aria-current={view==='lab'?'step':undefined} data-next-action={shut&&view==='challenge'||undefined} onClick={openLab}><b>1</b><span className="rail-label">탐구 {baseReady?'✓':''}</span></button>{hasMaker&&<><span aria-hidden="true">→</span><button aria-label={`2 주문 제작${makerDone?' 완료':''}`} disabled={!baseReady} aria-current={view==='build'?'step':undefined} onClick={()=>setView('build')}><b>2</b><span className="rail-label">주문 제작 {makerDone?'✓':''}</span></button></>}<span aria-hidden="true">→</span><button aria-label={`${hasMaker?3:2} 새 의뢰 ${done}/${total}`} disabled={!baseReady} aria-current={view==='challenge'?'step':undefined} onClick={()=>setView('challenge')}><b>{hasMaker?3:2}</b><span className="rail-label">새 의뢰 {done===total?'✓':''}</span></button><span aria-hidden="true">→</span><button aria-label={`${hasMaker?4:3} ${CONCEPT_SECONDS}초 개념 보기`} disabled={demo?!baseReady:!ready} onClick={onConcept}><b>{hasMaker?4:3}</b><span className="rail-label">개념 보기</span></button></nav>{screen==='S03'&&view==='lab'&&!runStage&&canDraw3d()&&<button type="button" className="run-view-switch" onClick={()=>chooseSampleView('3d')}>3D 시험 길로 하기</button>}{demo&&view==='lab'&&!runStage&&<PlaybackButton/>}</div>
  {view==='build'&&baseReady?(screen==='S06'?<CarryMission onGuide={reportMaker}/>:<MakerMission screen={screen} onGuide={reportMaker}/>):view==='challenge'&&baseReady?<ChallengePanel screen={screen} onControlsChange={setChallengeControls} shut={shut} onShut={()=>setShut(true)} memory={challengeMemory.current}/>:guessFirst?<PreGuess screen={screen}/>:<Suspense fallback={<div className="loading">실험 도구를 준비하고 있어…</div>}>
   {screen==='S01'||screen==='S02'?<Umbrella screen={screen} onMessage={onMessage}/>:screen==='S03'?(runStage?<SampleRun key={runTry} onClassic={failed=>chooseSampleView('2d',failed)}/>:<Samples/>):screen==='S04'?<Assignments onMessage={onMessage}/>:screen==='S05'?<Solid/>:screen==='S06'?<Liquid prediction={<Prediction id="S06"/>} onNext={baseReady?continueActivity:undefined}/>:screen==='S07'||screen==='S08'?<Air screen={screen}/>:screen==='S09'?<CannonBuild/>:<CannonUse/>}
  </Suspense>}
  <footer className={`activity-footer${liquidLab?' liquid-lab-footer':''}`}><Companion key={screen} screen={screen} shut={shut}/><span id={guideId} className="next-step" role="status"><GuideText {...cue}/></span>{!liquidLab&&<button className={`primary ${view==='build'&&!makerDone||returning&&back.quiet?'optional-action':''}`} hidden={nextDisabled} aria-describedby={guideId} data-next-action={(!nextDisabled&&(view==='build'?makerDone:!(returning&&back.quiet)))||undefined} data-cta={(!nextDisabled&&nextLabel==='새 의뢰 풀기')||undefined} disabled={nextDisabled} onClick={footerPress}>{returning?back.label:nextLabel} <span aria-hidden="true">→</span></button>}</footer>
 </GuideContext.Provider>;
}
// 2026-11-21 그림 카드: 우산 재료 잇기의 천·금속·나무 카드 그림(scripts/prepare-picture-cards.mjs)
const materialCard:Record<string,string>={천:'/assets/generated/cards/material-cloth.webp',금속:'/assets/generated/cards/material-metal.webp',나무:'/assets/generated/cards/material-wood.webp'};
const observations={canopy:'얇고 잘 접혀.',frame:'가늘고 단단해.',handle:'나뭇결이 보여.'};
function Umbrella({screen,onMessage}:{screen:'S01'|'S02';onMessage:(s:string)=>void}){
 const {save,dispatch}=useGame();const [part,setPart]=useState<UmbrellaPart>('canopy'),[placements,setPlacements]=useState<Record<string,string>>({});
 const [observedPart,setObservedPart]=useState<UmbrellaPart|null>(null),[miss,setMiss]=useState('');
 // 2026-12-26 틀린 자리는 그 부분을 한 번 눌러(카드 없이) 관찰 기록을 다시 읽어야 카드를 다시 받는다. 화면 상태만 둔다.
 const [relook,setRelook]=useState<UmbrellaPart[]>([]);
 // 세 부분을 본 다음: 먼저 「무엇이 보였나」, 그다음 「그래서 무엇일까」(S06 옮기기와 같은 순서). 결론만 저장한다.
 const concluded=save.predictions.umbrellaConclusion==='many',[seen,setSeen]=useState(concluded),[wrongPick,setWrongPick]=useState('');
 const done=screen==='S01'?save.checkpoints.inspected:save.checkpoints.matched;
 const answerFor={canopy:'천',frame:'금속',handle:'나무'} as const;
 useActivityGuide(screen==='S01'?(done.length===3?(concluded?'세 부분을 보고 결론을 골랐어요!':seen?'그래서 우산은 어떤 물체일까요?':'세 부분에서 본 것을 골라요.'):observedPart===part&&done.includes(part)?'다른 부품 번호를 눌러 관찰해요.':'우산에서 관찰할 부품 번호를 눌러요.'):done.length===3?'세 부품에 재료를 모두 연결했어요!':relook.length?`${partNames[relook[0]]} 자리를 눌러 관찰 기록을 다시 읽어요.`:'재료 카드를 알맞은 부분에 놓아요.',screen==='S01'?'부품 번호':relook.length?`${partNames[relook[0]]} 자리`:'재료 카드');
 useExperimentPlayback({label:screen==='S01'?'부품 차례로 관찰':'',enabled:screen==='S01',run:async flow=>{for(const p of ['canopy','frame','handle'] as UmbrellaPart[]){if(flow.isStopped())return;setPart(p);setObservedPart(p);await flow.wait(save.settings.reducedMotion?450:1100);if(!flow.isStopped())dispatch({type:'inspect',part:p});}}});
 function observe(p:UmbrellaPart){setPart(p);setObservedPart(p);if(screen==='S01'&&!done.includes(p)){dispatch({type:'inspect',part:p});playSound('record');}}
 // The part's own observation from activity 1 is the evidence, so placing a card checks it right away.
 function place(m:string,p:UmbrellaPart){if(relook.includes(p)){onMessage(`먼저 ${partNames[p]} 자리를 눌러 관찰 기록을 다시 읽어요.`);playSound('retry');return;}setPart(p);setObservedPart(p);setPlacements(v=>({...v,[p]:m}));if(m!==answerFor[p]){setMiss(p);setRelook(v=>[p,...v]);onMessage(`${partNames[p]}의 관찰 기록을 다시 읽어 봐요.`);playSound('retry');return;}setMiss('');dispatch({type:'match',part:p,material:m,evidence:p});onMessage(`${partNames[p]} = ${m}! 맞아요.`);playSound('success');}
 return <div className={`activity-grid umbrella-stage ${screen==='S02'?'material-placement-stage':''}`}><div className="workspace">{screen==='S01'&&<ObjectViewport kind="umbrella" selected={observedPart!==part?'':part} onSelect={p=>observe(p as UmbrellaPart)} exploded={0} next={(['canopy','frame','handle'] as UmbrellaPart[]).find(p=>!done.includes(p))}/>}{screen==='S02'&&<div className="umbrella-assembly"><DragBoard guide={!relook.length} variant="cards" label="재료 카드를 점선 우산의 알맞은 부분에 끌어다 놓아요" renderTargets={({picked,place:put})=><UmbrellaBlueprint done={done} miss={miss} picked={picked} look={relook[0]} onPlace={p=>put(p)} onLook={p=>{setPart(p);setObservedPart(p);setRelook(v=>v.filter(x=>x!==p));}}/>} tokens={['나무','천','금속'].map(m=>({id:m,label:m,image:materialCard[m],placed:(['canopy','frame','handle'] as UmbrellaPart[]).some(p=>done.includes(p)&&answerFor[p]===m)}))} slots={(['canopy','frame','handle'] as UmbrellaPart[]).map(p=>{const m=done.includes(p)?answerFor[p]:placements[p];return {id:p,label:partNames[p],detail:done.includes(p)?'연결 ✓':miss===p?'다시 생각해 봐':undefined,filled:m,images:m&&materialCard[m]?[materialCard[m]]:undefined};})} onPlace={(m,p)=>place(m,p as UmbrellaPart)}/></div>}</div><div className="tools">
 <Panel title={screen==='S01'?'우산 부분 관찰':'재료를 고른 까닭'}><div className="compact-panel-top"><span className="stage-count">{done.length}/3 {screen==='S01'?'기록':'연결'}</span><Info label={screen==='S01'?'관찰 도움말':'관찰·확대'} title={`${partNames[part]} 관찰`}><p>{observations[part]}</p><p>이 우산에 쓰인 재료를 조사해. 겉모습만으로 모든 제품의 재료를 확정할 수는 없어.</p></Info></div>
 <ObjectMatter object="우산"/>
 {/* 한 화면 글 줄이기(2026-12-22): 셋을 다 연결하면 「부품 → 재료 ✓」 요약만 남기고, 관찰 글은 그림에서 살펴보는 부품 것만 편다. */}
 <ol className="part-notebook">{(['canopy','frame','handle'] as UmbrellaPart[]).map((p,i)=>{const recorded=done.includes(p),seen=screen==='S02'||recorded,placed=placements[p];return <li key={p} className={`part-observation-card ${recorded?'is-recorded':screen==='S01'?'is-empty':''} ${p===part&&observedPart===p?'is-current':''}`}><i className={`part-texture part-texture-${p}`} aria-hidden="true"/><div><h4>{i+1}. {partNames[p]}{screen==='S02'&&<b className="part-link">{recorded?`→ ${answerFor[p]} ✓`:placed&&miss===p?`→ ${placed}?`:'→ ?'}</b>}</h4>{seen&&(screen==='S01'||done.length<3||p===part&&observedPart===p)&&<p>{observations[p]}</p>}</div>{recorded&&screen==='S01'&&<span className="record-stamp" aria-hidden="true">✓</span>}</li>;})}</ol>
 {screen==='S01'&&done.length===3&&<div className="umbrella-conclusion" data-next-action={!concluded||undefined}>
  <h4>{seen?'그래서 우산은?':'세 부분에서 무엇이 보였나?'}</h4>
  {!seen?<div className="stage-conclusion-options"><Choice selected={wrongPick==='same'} wrong onClick={()=>{setWrongPick('same');onMessage('세 부분의 관찰 기록을 다시 견줘 봐요.');playSound('retry');}}>세 부분 모습이 같아</Choice><Choice selected={false} onClick={()=>{setWrongPick('');onMessage('');setSeen(true);playSound('select');}}>부분마다 모습이 달라</Choice></div>
  :<div className="stage-conclusion-options"><Choice selected={concluded} onClick={()=>{setWrongPick('');onMessage('');dispatch({type:'prediction',key:'umbrellaConclusion',value:'many'});playSound('record');}}>여러 재료로 만든 물체</Choice><Choice selected={wrongPick==='one'} wrong onClick={()=>{setWrongPick('one');onMessage('부분마다 달랐던 모습을 다시 떠올려 봐요.');playSound('retry');}}>한 가지 재료로 만든 물체</Choice></div>}
 </div>}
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
 return <div className="activity-grid pre-guess-stage"><section className="tool-panel prediction-inline pre-guess" data-next-action="true" aria-labelledby="pre-guess-title"><h3 id="pre-guess-title">{q.question}</h3><div className="stack">{q.options.map(([value,label])=><Choice key={value} selected={false} onClick={()=>dispatch({type:'prediction',key:preKey(screen),value})}>{label}</Choice>)}</div><p className="pre-guess-note">맞히지 않아도 괜찮아요.</p></section></div>;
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
 // 2026-12-26 결론을 잘못 고르면 두 보기가 닫히고, 용기를 한 번 다시 눌러 토막을 옮겨 보면 열린다. 보기 차례는 저장마다 섞는다.
 const [shut,setShut]=useState(solidWrong);
 useActivityGuide(!save.predictions.S05?'먼저 예상을 골라요.':!solidMoved?'아직 안 가 본 용기를 눌러 토막을 옮겨요.':shut&&solidMoved?'용기를 다시 눌러 처음 점선과 토막을 맞춰 봐요.':'토막의 모양과 크기를 비교해 설명을 골라요.',!save.predictions.S05?'예상':!solidMoved||shut?'용기':'모양과 크기');
 function move(i:number){if(!save.predictions.S05)return;setContainer(i);setShut(false);dispatch({type:'solid',container:i});}
 useExperimentPlayback({label:'세 용기로 옮기기',enabled:!!save.predictions.S05,run:async flow=>{for(const i of [0,1,2]){if(flow.isStopped())return;move(i);playSound('drop');await flow.wait(save.settings.reducedMotion?350:750);}}});
 return <div className="activity-grid solid-stage"><div className="workspace"><SolidLab container={container} visited={save.checkpoints.solid} enabled={!!save.predictions.S05} again={shut&&solidMoved} onMove={move}/></div><div className="tools"><Prediction id="S05"/>{!save.predictions.S05?null:save.checkpoints.solid.length===3?<Panel title="옮기기 전과 후를 비교해"><div className="stage-conclusion-options" data-next-action={save.predictions.solidConclusion!=='same'&&!shut||undefined}>{shuffled(['same','change'] as const,save.design.attemptId+'S05').map(v=>v==='same'?<Choice key={v} disabled={shut} selected={save.predictions.solidConclusion==='same'} onClick={()=>dispatch({type:'prediction',key:'solidConclusion',value:'same'})}>나무토막의 모양과 크기는 그대로야.</Choice>:<Choice key={v} disabled={shut} selected={save.predictions.solidConclusion==='change'&&shut} wrong onClick={()=>{dispatch({type:'prediction',key:'solidConclusion',value:'change'});setShut(true);}}>용기 모양대로 나무토막이 변했어.</Choice>)}</div>{save.predictions.solidConclusion==='same'&&<p className="sample-feedback success" role="status">세 용기 모두에서 토막이 점선에 꼭 맞았어요. 모양도 크기도 그대로였어요.</p>}</Panel>:<Panel title={`세 용기로 옮겨 보기 · ${save.checkpoints.solid.length}/3`}><div className="mini-progress" aria-hidden="true">{['처음 컵','넓은 용기','길쭉한 용기'].map((n,i)=><span key={n} className={save.checkpoints.solid.includes(i)?'done':''}>{n} {save.checkpoints.solid.includes(i)?'✓':'○'}</span>)}</div></Panel>}</div></div>;
}
function Air({screen}:{screen:'S07'|'S08'}){
 const {save,dispatch}=useGame();const [dry,setDry]=useState(!!save.checkpoints.closed),[down,setDown]=useState(!!save.checkpoints.closed),[vent,setVent]=useState(screen==='S08'&&!!save.checkpoints.open),[show,setShow]=useState(false),[observed,setObserved]=useState(false),[bag,setBag]=useState(false),[pumps,setPumps]=useState(save.checkpoints.inflated?3:0),[retesting,setRetesting]=useState(false);
 // S07: the learner's guess before the cup goes down, and what they say they saw after (screen state only; the save keeps the trial).
 // A step changes what sits under the finger (the panel shrinks and the retry button moves up). A second tap right after a step is a double tap, not a choice.
 const steppedAt=useRef(0),step=()=>{steppedAt.current=performance.now();},doubleTap=()=>performance.now()-steppedAt.current<450;
 const [tissueGuess,setTissueGuess]=useState<'wet'|'dry'|null>(null),[tissueSeen,setTissueSeen]=useState<'wet'|null>(null);const recordedS07=screen==='S07'&&!!save.checkpoints.closed&&!retesting;
 useEffect(()=>{setObserved(false);if(!down)return;const t=setTimeout(()=>setObserved(true),save.settings.reducedMotion?200:vent?1500:900);return()=>clearTimeout(t);},[down,vent,save.settings.reducedMotion]);
 useEffect(()=>{if(!observed||!down)return;if(screen==='S08'&&vent&&save.checkpoints.closed&&!save.checkpoints.open){dispatch({type:'air',open:true});playSound('record');}},[observed,down,vent,screen]);
 // 2026-12-26 「물에 젖었어」를 고르면 두 보기가 닫히고, 「다시 해 보기」(repeat가 tissueSeen을 지운다)로 다시 해 보면 열린다.
 function sawTissue(answer:'dry'|'wet'){if(doubleTap()||tissueSeen)return;step();if(answer==='wet'){setTissueSeen('wet');playSound('retry');return;}setTissueSeen(null);setRetesting(false);if(!save.checkpoints.closed)dispatch({type:'air',open:false});playSound('record');}
 const [airGuess,setAirGuess]=useState<'depth'|null>(null),compared=save.checkpoints.airCompared&&!retesting,compareReady=vent&&observed&&comparableAir(save.checkpoints.closed,save.checkpoints.open);
 function repeat(){if(doubleTap())return;setRetesting(true);setDry(screen==='S08');setDown(screen==='S08');setVent(false);setShow(false);setObserved(false);setBag(false);setPumps(0);setAirGuess(null);setTissueGuess(null);setTissueSeen(null);}
 useActivityGuide(screen==='S07'?(!dry?'컵 안쪽의 휴지를 먼저 확인해요.':!down&&!tissueGuess&&!recordedS07?'휴지가 어떻게 될지 예상을 골라요.':!down?'컵을 아래로 끌어 물에 넣어요.':!observed?'컵 안쪽 위의 휴지를 살펴봐요.':tissueSeen?'「다시 해 보기」로 컵 안쪽 위의 휴지를 다시 봐요.':'휴지가 어떻게 됐는지 보고 골라요.'):!vent?'「컵 살짝 기울이기」를 누르고 기포를 살펴봐요.':!save.checkpoints.open?'기포와 물높이를 살펴봐요.':!compared?(airGuess?'두 컵의 깊이가 같은지 물 표면과 비교해요.':'기포와 물높이를 보고 까닭을 골라요.'):'그림 속 펌프 손잡이를 꾹 눌러 주머니 모양을 살펴봐요.',screen==='S07'?(!dry?'마른 휴지':!down&&!tissueGuess&&!recordedS07?'예상':!down?'컵을 물속에 넣기':tissueSeen?'다시 해 보기':'휴지'):!vent?'컵 기울이기':!compared?(airGuess?'깊이':'물높이'):'주머니 모양');
 function lower(){if(screen==='S08'||dry&&(tissueGuess||recordedS07)){step();setDown(true);playSound('air');}}
 function open(){step();setDown(true);setVent(true);playSound('air');}
 // 비교를 마치면 바로 펌프 그림으로 넘어가 그림 속 손잡이를 누르게 한다(「컵 다시 비교」로 되돌아갈 수 있다).
 useEffect(()=>{if(screen==='S08'&&compared)setBag(true);},[compared,screen]);
 function pump(){step();setBag(true);const n=Math.min(3,pumps+1);setPumps(n);playSound('air');if(n===3)dispatch({type:'inflate'});}
 useExperimentPlayback({label:screen==='S07'?'휴지와 공기 관찰':compared?'공기 주머니 부풀리기':'컵 기울여 보기',enabled:screen==='S07'||!save.checkpoints.open||compared||retesting,run:async flow=>{if(screen==='S07'){setDry(true);await flow.wait(350);setDown(true);playSound('air');await flow.wait(save.settings.reducedMotion?350:1000);if(!flow.isStopped())dispatch({type:'air',open:false});}else if(compared){const start=save.checkpoints.inflated?0:pumps;setBag(true);setPumps(start);for(let n=start+1;n<=3;n++){await flow.wait(450);if(flow.isStopped())return;setPumps(n);playSound('air');if(n===3)dispatch({type:'inflate'});}}else{setDown(true);setVent(true);playSound('air');await flow.wait(save.settings.reducedMotion?350:1000);if(!flow.isStopped())dispatch({type:'air',open:true});}}});
 return <div className="activity-grid air-stage"><div className="workspace">{bag?<><ExperimentCanvas kind="bag" inflated={pumps>=3} pumps={pumps} reduced={save.settings.reducedMotion} onAction={pumps<3?pump:undefined}/><div className="pump-meter"><span style={{width:`${pumps/3*100}%`}}/></div></>:<AirLab down={down} vent={vent} show={show} enabled={screen==='S08'||dry&&(!!tissueGuess||recordedS07)} hold={dry?'먼저 휴지가 어떻게 될지 예상해요.':undefined} onLower={lower} onVent={screen==='S08'?open:undefined}/>}
 <div className="tab-row">{(screen==='S08'||down&&(save.completedScreens.includes('S07')||save.challengeResults.some(r=>r.id==='S07-a')))&&!bag&&<button aria-pressed={show} onClick={()=>setShow(!show)}>공기 위치 {show?'표시 끄기':'표시 켜기'}</button>}{screen==='S08'&&compared&&<button onClick={()=>setBag(!bag)}>{bag?'컵 다시 비교':'공기 주머니 보기'}</button>}</div></div><div className="tools">
 {screen==='S07'?<Panel title={!dry?'빈 컵 속에는 무엇이 있을까?':!down&&!tissueGuess&&!recordedS07?'컵을 물속에 넣으면 휴지는?':down&&observed&&!recordedS07?'휴지는 어떻게 됐나요?':recordedS07?'휴지 말고 뭐가 또 있을까?':'컵을 물속에 넣으면 휴지는?'}>
 {!dry?<div className="stage-action-pair"><button className="primary full" data-next-action="true" onClick={()=>{step();setDry(true);playSound('select');}}>마른 휴지 먼저 확인</button></div>
 :!down&&!tissueGuess&&!recordedS07?<div className="stage-conclusion-options" data-next-action="true"><Choice selected={false} onClick={()=>{if(doubleTap())return;step();setTissueGuess('wet');}}>물에 젖을 것 같아</Choice><Choice selected={false} onClick={()=>{if(doubleTap())return;step();setTissueGuess('dry');}}>안 젖을 것 같아</Choice></div>
 :!down?<div className="stage-action-pair"><button className="primary full" data-next-action="true" onClick={()=>{if(!doubleTap())lower();}}>컵을 물속에 넣기</button></div>
 :observed&&!recordedS07?<><div className="stage-conclusion-options" data-next-action={!tissueSeen||undefined}>{shuffled(['dry','wet'] as const,save.design.attemptId+'S07').map(v=>v==='dry'?<Choice key={v} disabled={!!tissueSeen} selected={false} onClick={()=>sawTissue('dry')}>마른 채 그대로야</Choice>:<Choice key={v} disabled={!!tissueSeen} selected={tissueSeen==='wet'} wrong onClick={()=>sawTissue('wet')}>물에 젖었어</Choice>)}</div>{tissueSeen&&<p className="sample-feedback retry" role="status">「다시 해 보기」로 컵 안쪽 위의 휴지를 다시 봐요. 물이 어디까지 올라왔나요?</p>}</>
 :recordedS07&&<div className="evidence-card"><small>관찰 기록 ✓</small><p>휴지가 <b>안 젖었어요.</b> 물이 <b>컵 위까지 못 올라왔어요.</b></p>{tissueGuess==='wet'&&<p>예상과 달랐어요!</p>}</div>}</Panel>:compared?<><div className="compact-panel-top"><span className="stage-count">컵 비교 ✓</span><Info label="비교 기록 보기"><p>컵만 살짝 기울였어요. 곧게 두면 공기가 남아 휴지가 말라요. 기울이면 공기가 가장자리로 빠져나가고 물이 들어와요.</p></Info></div><Panel title="공기를 넣으면?"><button className="secondary full" disabled={pumps===3} data-next-action={pumps<3||undefined} onClick={pump}>{pumps===3?'공기 주머니 완성 ✓':`펌프를 세 번 눌러 봐 · ${pumps}/3`}</button>{pumps===3&&<p className="sample-feedback success" role="status">넣을수록 주머니가 부풀었어요.</p>}</Panel></>:<Panel title={compareReady?'물이 더 들어온 까닭은?':'컵을 살짝 기울이면?'}>{!vent?<button className="primary full" data-next-action="true" onClick={open}>컵 살짝 기울이기</button>:!compareReady&&<span className="stage-count">컵 기울임 ✓</span>}{compareReady&&<div className="stage-conclusion-options" data-next-action="true"><Choice selected={airGuess==='depth'} wrong onClick={()=>setAirGuess('depth')}>컵을 더 깊게 넣었어요</Choice><Choice selected={false} onClick={()=>{step();dispatch({type:'airCompare'});setRetesting(false);}}>공기가 빠져나간 자리에 물이 들어왔어요</Choice></div>}</Panel>}
 {(screen==='S07'?dry:vent||compared)&&<button className="secondary full air-retry" data-next-action={screen==='S07'&&!!tissueSeen||undefined} onClick={repeat}>{screen==='S07'?'다시 해 보기':'같은 조건으로 다시 실험하기'}</button>}{retesting&&!vent&&<p className="small-note air-reset" role="status">{screen==='S08'?'시작 조건: 같은 컵 · 같은 깊이 · 입구 아래 · 컵 곧게 · 마른 휴지':'처음부터: 마른 휴지 먼저 확인해요'}</p>}
 </div></div>;
}
