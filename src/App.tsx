import {lazy,Suspense,useEffect,useRef,useState} from 'react';
import {WorkshopRestoration} from './components/WorkshopRestoration';
import {useGame} from './state/GameContext';
import {screens,stages,evidenceNames,npcNames,missions,restored,recovery,activityToResume,canAccess,canFinalize,canComplete,canPractice,shortNames,voiceOff,mapEncounterIds,type Route,type Phase,type Screen} from './domain/model';
import {MapEntryBoundary} from './components/MapEntryBoundary';
import {NpcVoice} from './components/NpcVoice';
import {NpcDialogue} from './components/NpcDialogue';
import {Icon} from './components/Icon';
import {playTurnLine,stopLine} from './services/lineVoice';
import {voiceFor} from './domain/voiceLines';
import {Modal} from './components/Modal';
import {ConceptVideo} from './components/ConceptVideo';
import {SettingsDialog} from './components/SettingsDialog';
import {StoryFilm,filmSeen,forgetFilms,type FilmKind} from './components/StoryFilm';
import {worldDestinations,type MapDirection,type MapPoint} from './domain/worldMap';
import {startAudio,updateAudio,clickSound,stopAudio,setMusic} from './services/audio';
import {registerOffline} from './services/offline';
import {RewardCardSlots,earnRewardCard} from './reward-card-set';
import {MapPlay,clearMapExtras,walkToFoe} from './map-play';
let worldModule:Promise<typeof import('./game/WorldCanvas')>|undefined;
function loadWorld(){
 return worldModule??=import('./game/WorldCanvas').catch(error=>{worldModule=undefined;throw error;});
}
const WorldCanvas=lazy(loadWorld);
let walkSeq=0;
const FinalPanels=lazy(()=>import('./screens/FinalPanels'));
const portrait=(npc:string)=>npc==='moru'?'/assets/generated/companion.webp':`/assets/characters/${npc}.webp`;
const openingStory=[
 {npc:'tori',name:'토리',voice:'/assets/audio/npc-elevenlabs/tori-welcome.mp3',title:'멈춰 버린 숲속 공방',text:'물질 코어가 멈추면서 재료 정보가 뒤섞였어요. 친구들과 공방을 다시 움직여 주세요.'},
 {npc:'moru',name:'모루',voice:'/assets/audio/npc-elevenlabs/moru-story.mp3',title:'발견을 모으면, 마을이 깨어나요',text:'한 번에 한 가지를 바꿔 실험해요. 무엇이 달라졌는지 기록해 친구의 새 부탁을 해결해요.'},
 {npc:'banguli',name:'방울이',voice:'/assets/audio/npc-elevenlabs/banguli-story.mp3',title:'마지막 발명가는 바로 나!',text:'마지막에는 공기 물대포를 만들어요. 관찰 기록으로 재료를 고르고, 쏴 보고 고쳐요.'},
];

// Teacher demo walks every activity, then the final report steps, in this order.
const demoSteps:{route:Route;phase:Phase}[]=[...screens.map(s=>({route:s.id as Route,phase:'activity' as Phase})),...(['report','core','ending','certificate'] as Phase[]).map(phase=>({route:'S10' as Route,phase}))];
type ModalKind='settings'|'evidence'|'mission'|'reward'|'reset'|'restart'|'story'|'concept'|null;
export default function App(){
 const {save,student,demo,practice,notice,dispatch}=useGame();
 const [modal,setModal]=useState<ModalKind>(null),[selectedStage,setSelectedStage]=useState(0),[target,setTarget]=useState<number|null>(null),[arrived,setArrived]=useState<number|null>(null),[toast,setToast]=useState(''),[direction,setDirection]=useState<MapDirection|null>(null),[guide,setGuide]=useState(false),[conceptAdvance,setConceptAdvance]=useState(false),[storyStep,setStoryStep]=useState(0),[hand,setHand]=useState(false),[overview,setOverview]=useState(false),[reveal,setReveal]=useState<number|null>(null);
 const guideAnchor=useRef<HTMLDivElement>(null),guidedDoor=useRef<number|null>(null),directDoor=useRef<number|null>(null);
 const labels=useRef<HTMLElement>(null),pendingReveal=useRef<number|null>(null);
 const [clearCore,setClearCore]=useState(false);
 // A tapped map node: WorldCanvas walks there and reports arrival by id; then runs once.
 const [walkTo,setWalkTo]=useState<{x:number;y:number;id:number}|null>(null),walkThen=useRef<{id:number;then?:()=>void}|null>(null);
 function walkMap(point:MapPoint,then?:()=>void){cancelMapWalk();setGuide(false);setOverview(false);setHand(false);const id=++walkSeq;walkThen.current={id,then};setWalkTo({x:point.x,y:point.y,id});}
 const coreCompletedBefore=useRef(save.coreComplete),pendingCoreDialogue=useRef(false);
 const [homeDressed,setHomeDressed]=useState(false),[mapReady,setMapReady]=useState(false),[mapSlow,setMapSlow]=useState(false),[mapFailed,setMapFailed]=useState(false);
 const focusActivity=useRef(false);
 // 인트로(처음 시작할 때)·아웃트로(처음 인증서에 왔을 때) 이야기 영상. then은 영상이 끝나거나 건너뛴 뒤 할 일.
 const [film,setFilm]=useState<{kind:FilmKind;then?:()=>void}|null>(null);
 const history=useRef<{route:Route;phase:Phase}[]>([]),previousDemo=useRef(demo);
 const route=save.lastRoute,phase=save.lastPhase,screen=screens.find(s=>s.id===route),stage=screen?stages[screen.stage-1]:null;
 useEffect(()=>{
  if(route!=='home'){setHomeDressed(false);return;}
  const timer=window.setTimeout(()=>setHomeDressed(true),650);
  return()=>clearTimeout(timer);
 },[route]);
 useEffect(()=>{
  if(route!=='world'){setMapReady(false);setMapSlow(false);setMapFailed(false);return;}
  if(mapReady||mapFailed)return;
  const timer=window.setTimeout(()=>setMapSlow(true),3000);
  return()=>clearTimeout(timer);
 },[route,mapReady,mapFailed]);
 useEffect(()=>{
  if(route!=='home'||modal!=='story')return;
  const warm=()=>{
   const connection=(navigator as Navigator&{connection?:{saveData?:boolean;effectiveType?:string}}).connection;
   if(!document.hidden&&navigator.onLine&&!connection?.saveData&&!/^(slow-)?2g$/.test(connection?.effectiveType||''))
    void loadWorld().catch(()=>{/* The map's boundary handles errors on entry. */});
  };
  if(typeof requestIdleCallback==='function'){const id=requestIdleCallback(warm,{timeout:700});return()=>cancelIdleCallback(id);}
  const timer=window.setTimeout(warm,300);
  return()=>clearTimeout(timer);
 },[route,modal]);
 // 모루의 길 안내 말풍선을 열면 그 글을 읽는다. 악당 대사가 나오는 중이면 그 뒤에(최대 2초) 읽고, 말풍선을 닫아도 악당 대사는 끊지 않는다.
 useEffect(()=>{if(!guide||route!=='world')return;playTurnLine(voiceFor(document.getElementById('map-moru-hint')?.textContent),'guide');return()=>stopLine('guide');},[guide,route,save.evidence.length,save.coreComplete]);
 useEffect(()=>{
  if(!screen||!focusActivity.current)return;
  focusActivity.current=false;
  document.querySelector<HTMLElement>('.activity-heading h1')?.focus({preventScroll:true});
 },[screen]);
 const reducedMotion=save.settings.reducedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const isActivity=!!screen&&phase==='activity',nextStage=Math.min(save.evidence.length,5),progress=recovery(save);
 const [Activity,setActivity]=useState<typeof import('./screens/Activities').Activity|null>(null);
 const [activityFailed,setActivityFailed]=useState(false);
 useEffect(()=>{
  if(!isActivity||Activity)return;
  let active=true;
  void import('./screens/Activities').then(module=>{if(active)setActivity(()=>module.Activity);},()=>{if(active)setActivityFailed(true);});
  return()=>{active=false;};
 },[isActivity,Activity]);
 useEffect(()=>{
  if(!import.meta.env.PROD||!isActivity||demo)return;
  const timer=window.setTimeout(registerOffline,3000);
  return()=>clearTimeout(timer);
 },[isActivity,demo]);
 const resumeActivity=activityToResume(save,save.resumeActivity);
 const hasProgress=!!resumeActivity||student.completedScreens.length>0||student.checkpoints.inspected.length>0||student.observations.length>0;
 // 아웃트로는 이번에 코어를 다시 켠 학생에게만 저절로(옛 완료 기록으로 인증서를 열 때는 뜨지 않음). 인증서 화면의 버튼·설정에서는 언제든 다시 본다.
 const sawIncomplete=useRef(!save.coreComplete);
 useEffect(()=>{if(!save.coreComplete)sawIncomplete.current=true;},[save.coreComplete]);
 useEffect(()=>{if(route==='S10'&&phase==='certificate'&&save.coreComplete&&sawIncomplete.current&&!demo&&!film&&!filmSeen('outro'))setFilm({kind:'outro'});},[route,phase,save.coreComplete,demo]);
 useEffect(()=>{const replay=(e:Event)=>setFilm({kind:(e as CustomEvent<FilmKind>).detail});window.addEventListener('story-film',replay);return()=>window.removeEventListener('story-film',replay);},[]);
 // 헤더 소리 버튼은 전체 켜기·끄기: 배경 음악·효과음·목소리 중 하나라도 들리면 「끄기」(전체 음소거), 모두 꺼져 있으면 「켜기」(꺼 둔 갈래가 전부면 기본 크기로 켠다).
 const soundOn=!save.settings.muted&&(save.settings.bgm>0||save.settings.sfx>0||save.settings.voice);
 function toggleSound(){const s=save.settings;dispatch({type:'settings',value:soundOn?{muted:true}:s.bgm>0||s.sfx>0||s.voice?{muted:false}:{muted:false,bgm:.2,sfx:.4,voice:true}});}
 function navigate(next:Route,nextPhase:Phase='activity'){history.current.push({route,phase});dispatch({type:'navigate',route:next,phase:nextPhase});setModal(null);clickSound();}
 function back(){if(modal){setModal(null);return;}const previous=history.current.pop();if(previous&&(demo||canAccess(save,previous.route,previous.phase)))dispatch({type:'navigate',...previous});else if(route==='world')dispatch({type:'navigate',route:'home'});else if(screen)dispatch({type:'navigate',route:'world'});}
 useEffect(()=>updateAudio(save.settings),[save.settings]);
 useEffect(()=>setMusic(phase==='ending'||phase==='certificate'?'finale':'main'),[phase]);
 useEffect(()=>{document.addEventListener('pointerdown',startAudio,{once:true});document.addEventListener('keydown',startAudio,{once:true});return()=>{document.removeEventListener('pointerdown',startAudio);document.removeEventListener('keydown',startAudio);stopAudio();};},[]);
 useEffect(()=>{document.documentElement.dataset.reduced=String(save.settings.reducedMotion);},[save.settings.reducedMotion]);
 useEffect(()=>{
  if(demo||!save.coreComplete)pendingCoreDialogue.current=false;
  else if(!coreCompletedBefore.current)pendingCoreDialogue.current=true;
  coreCompletedBefore.current=save.coreComplete;
 },[save.coreComplete,demo]);
 useEffect(()=>{if(previousDemo.current!==demo){history.current=[];cancelMapWalk();pendingReveal.current=null;setReveal(null);previousDemo.current=demo;}},[demo]);
 useEffect(()=>{window.scrollTo(0,0);cancelMapWalk();setDirection(null);setGuide(false);setHand(false);setOverview(false);if(route!=='world'){setReveal(null);setClearCore(false);}else if(pendingReveal.current!==null){setReveal(pendingReveal.current);pendingReveal.current=null;}else if(pendingCoreDialogue.current){setClearCore(true);pendingCoreDialogue.current=false;}},[route,phase]);
 useEffect(()=>{if(modal){setDirection(null);if(guidedDoor.current!==null||directDoor.current!==null)cancelMapWalk();}},[modal]);
 const shownUrl=useRef('');
 useEffect(()=>{const hash=(e?:Event)=>{const [r,p]=location.hash.slice(1).split('/');if(['home','world',...screens.map(s=>s.id)].includes(r)){if(e)setModal(null);dispatch({type:'navigate',route:r as Route,phase:(['report','core','ending','certificate'].includes(p)?p:'activity') as Phase});
  // A locked link is refused and nothing re-renders: put the address back on the screen that is still shown (F15).
  if(e)window.setTimeout(()=>{if(shownUrl.current&&location.hash!==shownUrl.current)window.history.replaceState(window.history.state,'',shownUrl.current);},80);}};hash();window.addEventListener('hashchange',hash);return()=>window.removeEventListener('hashchange',hash);},[]);
 // Browser back stays in the app: history holds one entry per level (home 0 → map 1 → activity 2), so back goes activity → map → home,
 // and back on home leaves as usual. Same-level moves replace the entry; moving up in the app rewinds the history to that level.
 useEffect(()=>{
  if(demo)return;
  const url=`#${route}${route==='S10'&&phase!=='activity'?'/'+phase:''}`,depth=route==='home'?0:route==='world'?1:2;
  shownUrl.current=url;
  const h=window.history,at=(h.state as {appDepth?:number}|null)?.appDepth;
  if(at===undefined){h.replaceState({appDepth:0},'',depth?'#home':url);if(depth===2)h.pushState({appDepth:1},'','#world');if(depth)h.pushState({appDepth:depth},'',url);return;}
  if(depth===at){if(location.hash!==url)h.replaceState({appDepth:depth},'',url);return;}
  if(depth>at){if(at===0&&depth===2)h.pushState({appDepth:1},'','#world');h.pushState({appDepth:depth},'',url);return;}
  h.go(depth-at);
 },[route,phase,demo]);
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),5000);return()=>clearTimeout(t);},[toast]);
 function finish(){if(!screen||!canComplete(save,screen.id as Screen))return;if(screen.next==='world'&&stage&&!save.evidence.some(e=>e.id===`E0${stage.id}`))pendingReveal.current=stage.id-1;dispatch({type:'complete',screen:screen.id as Screen});clickSound(true,true);setConceptAdvance(true);setModal('concept');}
 function continueAfterConcept(){if(!screen)return;setConceptAdvance(false);if(screen.next==='world'&&!practice)setModal('reward');else navigate(screen.next as Route);}
 // 다시 실험(2026-12-22): 끝낸 공방을 저장하지 않는 연습 사본으로 처음부터 다시 한다. 지도로 나가면 끝난다.
 function startPractice(){dispatch({type:'practice',stage:selectedStage});focusActivity.current=true;navigate(stages[selectedStage].screens[0] as Screen);}
 const wasPractice=useRef(practice);
 useEffect(()=>{if(wasPractice.current===practice)return;wasPractice.current=practice;if(practice)setToast('다시 실험이에요. 기록과 인증서는 그대로 남아요.');else if(student.completedScreens.length)setToast('다시 실험 끝! 기록과 인증서는 그대로예요.');},[practice]);
 function isOpen(i:number){return demo||(i===5?canFinalize(save)||save.coreComplete:canAccess(save,stages[i].screens[0] as Screen));}
 function cancelMapWalk(){guidedDoor.current=null;directDoor.current=null;setTarget(null);setArrived(null);}
 function pickDestination(i:number,guided=false){
  guidedDoor.current=null;directDoor.current=null;
  if(!isOpen(i)){cancelMapWalk();setToast(i===5?'다섯 공방의 연구 기록을 모으고 물대포로 제작소 세 곳을 먼저 고쳐 주세요.':`${stages[i-1].name}의 연구 기록을 먼저 모아 주세요.`);return;}
  if(arrived===i&&guided){enter(i);return;}
  guidedDoor.current=guided?i:null;setSelectedStage(i);if(arrived!==i)setArrived(null);setDirection(null);setOverview(false);setHand(false);setTarget(i);setGuide(false);
 }
 function onArrive(i:number){if(target!==null&&target!==i)return;if(directDoor.current===i){directDoor.current=null;setArrived(i);nextEntry()?.go();return;}if(!isOpen(i))return;setSelectedStage(i);setArrived(i);if(guidedDoor.current===i){guidedDoor.current=null;enter(i);}}
 // 「활동 시작」: 연구원이 지도에서 그 공방 문까지 걸어간 뒤에 활동으로 들어간다. 지도를 못 쓸 때만 바로 들어간다.
 function walkThenStart(){const entry=nextEntry();if(!entry)return;if(!mapReady||mapFailed){entry.go();return;}cancelMapWalk();setSelectedStage(entry.door);setDirection(null);setOverview(false);setHand(false);setGuide(false);setTarget(entry.door);directDoor.current=entry.door;}
 function enter(i:number){if(!isOpen(i))return;if(i===5)navigate('S10',save.coreComplete?'certificate':'report');else{setSelectedStage(i);setModal('mission');}}
 function enterStage(fromStart=false,index=selectedStage){if(!isOpen(index))return;if(index===5){navigate('S10',save.coreComplete?'certificate':'report');return;}const entry=stages[index];const first=entry.screens[0] as Screen,second=entry.screens[1] as Screen;focusActivity.current=true;navigate(!fromStart&&save.completedScreens.includes(first)?second:first);}
 // 다음 활동이 있는 공방 문(door)과 그 활동으로 들어가는 동작(go).
 function nextEntry():{door:number;go:()=>void}|null{
  if(nextStage===5){
   const finalPhase=save.coreComplete?'certificate':'report';
   if(demo||canAccess(save,'S10',finalPhase))return {door:5,go:()=>{focusActivity.current=true;navigate('S10',finalPhase);}};
  }
  for(let i=Math.min(nextStage,4);i>=0;i--){
   const [first,second]=stages[i].screens as [Screen,Screen];
   const destination=save.completedScreens.includes(first)&&canAccess(save,second)?second:first;
   if(demo||canAccess(save,destination))return {door:i,go:()=>{focusActivity.current=true;navigate(destination);}};
  }
  return null;
 }
 function enterWithoutMap(){nextEntry()?.go();}
 function mapRecovery(failed:boolean){
  return <section className="map-entry-recovery">
   <p role="status">{failed?'지도를 불러오지 못했어요. 탐구부터 시작할 수 있어요.':mapSlow?'지도가 늦게 열리고 있어요. 탐구부터 시작할 수 있어요.':'숲속 공방으로 가는 길을 준비해요…'}</p>
   {(failed||mapSlow)&&<div className="map-entry-actions"><button className="primary" onClick={enterWithoutMap}>탐구부터 시작하기</button><button className="secondary" onClick={()=>location.reload()}>지도 다시 불러오기</button></div>}
  </section>;
 }
 const demoIndex=demoSteps.findIndex(s=>s.route===route&&s.phase===phase);
 function demoGo(index:number){const step=demoSteps[Math.max(0,Math.min(demoSteps.length-1,index))];navigate(step.route,step.phase);}
 function demoNextStage(){const current=stage?.id??0;if(current>=5){if(demoIndex<demoSteps.length-1)demoGo(demoIndex+1);return;}navigate(stages[current].screens[0] as Route);}
 useEffect(()=>{if(!demo||!screen)return;const key=(e:KeyboardEvent)=>{if(modal||document.activeElement?.matches('input,select,textarea,[contenteditable=true]'))return;if(e.key==='ArrowLeft'&&demoIndex>0){e.preventDefault();demoGo(demoIndex-1);}else if(e.key==='ArrowRight'&&demoIndex<demoSteps.length-1){e.preventDefault();demoGo(demoIndex+1);}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);});
 // Labels follow the camera; the lower-right action stays available when its destination is out of view.
 function placeLabels(x:number,y:number,zoom:number,friend:MapPoint){const el=labels.current;if(!el)return;el.style.setProperty('--cam-x',`${x*zoom}px`);el.style.setProperty('--cam-y',`${y*zoom}px`);el.style.setProperty('--zoom',String(zoom));
  const w=el.clientWidth,h=el.clientHeight,short=h<560,top=overview?30:short?64:104,bottom=overview?30:short?78:124,origin=el.getBoundingClientRect(),controls=[...(el.closest('.route-world')?.querySelectorAll('.map-goal,.map-ability-bar,.map-tools,.map-next-action,.map-briefing-action,.topbar button')??[])].map(c=>c.getBoundingClientRect());
  const blocked=(left:number,top:number,right:number,bottom:number)=>controls.some(c=>c.width>0&&left+origin.left<c.right&&right+origin.left>c.left&&top+origin.top<c.bottom&&bottom+origin.top>c.top);
  const cue=guideAnchor.current;
  if(cue){const cx=(friend.x-x)*zoom,cy=(friend.y-y)*zoom,visible=!overview&&cx>=22&&cx<=w-22&&cy>=56&&cy<=h&&!blocked(cx-22,cy-44,cx+22,cy);
   cue.toggleAttribute('data-positioned',visible);
   if(visible){cue.style.left=`${cx}px`;cue.style.top=`${cy}px`;cue.style.setProperty('--map-hint-left',`${Math.max(12,Math.min(cx-160,w-12-Math.min(320,w-24)))-cx+22}px`);cue.toggleAttribute('data-hint-below',cy<230);controls.push(cue.getBoundingClientRect());}
  }
  el.querySelectorAll<HTMLElement>('.map-label').forEach((label,i)=>{const d=worldDestinations[i],sx=d.labelX*zoom-x*zoom,sy=d.labelY*zoom-y*zoom,half=label.offsetWidth/2+8,tall=label.offsetHeight/2+8,away=sx<half||sx>w-half||sy<top||sy>h-bottom||blocked(sx-half,sy-tall,sx+half,sy+tall);
   label.classList.toggle('offscreen',away);
  });}
 function story(){setStoryStep(0);setModal('story');}
 const nextActionStage=arrived!==null&&isOpen(arrived)?arrived:nextStage;
 const nextPlace=worldDestinations[nextActionStage].name;
 const mapWalking=target!==null&&arrived!==target;
 function startNew(){
  if(hasProgress){setModal('restart');return;}
  if(!demo&&!filmSeen('intro'))setFilm({kind:'intro',then:enterWithoutMap});
  else enterWithoutMap();
 }
 function resume(){
  if(!resumeActivity){enterWithoutMap();return;}
  focusActivity.current=true;
  navigate(resumeActivity);
 }
 const storyPage=openingStory[storyStep];
 const mapEncounters=save.origin==='student'?[...save.evidence.map(e=>['materials','properties','states','air','invention'][Number(e.id.slice(1))-1]),...(save.coreComplete?['core']:[])]:[];
 // 아직 물리치지 않은 악당 가운데 가장 늦게 나타난 것(방금 마친 공방 옆). 있으면 아래 큰 단추와 길 안내가 다음 공방보다 먼저 그리로 이끈다.
 const foe=mapEncounters.map(id=>mapEncounterIds.indexOf(id as typeof mapEncounterIds[number])).filter(i=>i>=0&&(save.mapHits[mapEncounterIds[i]]??0)<3).pop();
 const modalTitle=modal==='mission'?missions[selectedStage]?.[0]:modal==='reward'?'공방 복구 완료':modal==='reset'?'연구 기록 초기화':modal==='restart'?'새로 시작':modal==='story'?'공방을 깨우는 이야기':'나의 연구 수첩';
 const npcDialoguePilot=modal==='mission'||modal==='reward';
 const activityHeading=screen?<div className="activity-heading"><div><span className="stage-badge">{stage?.name}</span>{demo&&<span className="activity-number">시연</span>}<h1 tabIndex={-1}>{phase==='activity'?screen.title:{report:'연구 보고',core:'코어 재가동',ending:'공방 복구',certificate:'연구원 인증서'}[phase]}{practice&&<span className="practice-mark"> · 다시 실험</span>}</h1></div></div>:null;
 const demoToolbar=demo&&screen?<div className="demo-toolbar"><nav className="demo-step-pad" aria-label="교사용 활동 넘기기"><button aria-label="이전 활동" disabled={demoIndex<=0} onClick={()=>demoGo(demoIndex-1)}><Icon name="back"/></button><span><b>{demoIndex+1}</b> / {demoSteps.length}<small>← → 키로 넘겨요</small></span><button aria-label="다음 활동" disabled={demoIndex>=demoSteps.length-1} onClick={()=>demoGo(demoIndex+1)}><Icon name="back"/></button></nav>
 <button className="primary demo-next-stage" aria-label={(stage?.id??0)<5?`다음 스테이지 · ${stages[stage?.id??0].name}`:'다음 단계로'} disabled={demoIndex>=demoSteps.length-1} onClick={demoNextStage}>{(stage?.id??0)<5?'다음 공방':'다음 단계'} <Icon name="next"/></button></div>:null;
 return <div className={`app route-${route} ${demo?'demo-mode':''}`}>
 <header className="topbar" aria-label="공통 메뉴"><div className="global-controls">{route!=='home'&&<><button className="icon-button" aria-label="홈" onClick={()=>navigate('home')}><Icon name="home"/></button><button className="icon-button" aria-label="이전" onClick={back}><Icon name="back"/></button>{route!=='world'&&<button className="icon-button" aria-label="공방 지도" onClick={()=>navigate('world')}><Icon name="map"/></button>}</>}</div><div className="global-controls">{route==='world'&&<RewardCardSlots hits={save.mapHits} progress={save}/>}<button className="icon-button" aria-label={soundOn?'소리 끄기':'소리 켜기'} aria-pressed={soundOn} onClick={toggleSound}><Icon name={soundOn?'sound':'muted'}/></button><button className="icon-button" aria-label="설정" aria-expanded={modal==='settings'} onClick={()=>setModal('settings')}><Icon name="settings"/></button></div></header>
 {demo&&<div className="demo-ribbon">교사용 시연 · 학생 기록과 따로 진행해요</div>}
 {notice&&<div className="storage-notice" role="alert">{notice}</div>}
 <main className={screen?`activity-shell ${isActivity?'live-activity':'final-activity'}`:''} style={stage?{'--stage-bg':`url(/assets/backgrounds/stage-${stage.id}.webp)`} as React.CSSProperties:undefined}>
 {route==='home'&&<div className={`home-page${homeDressed?' home-dressed':''}`}><div className="home-hero"><div className="hero-copy home-title"><h1 className="home-logo-title"><img className="game-logo" src="/assets/logo.webp" width={900} height={230} fetchPriority="high" alt="물질 공방 대작전"/></h1><div className="hero-actions">
 {hasProgress&&<button className="primary gold" onClick={resume}>이어 하기</button>}
 <button className={hasProgress?'ghost':'primary gold'} onClick={startNew}>{hasProgress?'새로 시작':'시작하기'}</button></div></div><p className="home-credit">기획·제작: 옐샘 & ⓒ 아이스크림미디어</p></div></div>}
 {route==='world'&&<div className={`world-page ${overview?'overview':''}`} data-map-ready={mapReady}><div className="map-frame"><WorkshopRestoration/><div className="map-surface"><MapEntryBoundary fallback={mapRecovery(true)}><Suspense fallback={mapRecovery(false)}>{mapFailed?mapRecovery(true):<><WorldCanvas key={save.origin} clearStage={clearCore?'core':reveal!==null?worldDestinations[reveal]?.id:null} encounterIds={mapEncounters} mapHits={save.mapHits} onMapHit={(id,hits)=>{dispatch({type:'mapHit',id,hits});if(hits===3&&save.mapHits[id]===2)earnRewardCard(id,{...save.mapHits,[id]:3},reducedMotion);}} onReady={()=>{setMapReady(true);setMapSlow(false);}} onFailure={()=>{setMapFailed(true);setMapReady(false);}} onCamera={placeLabels} onPan={()=>{cancelMapWalk();setGuide(false);setOverview(false);setHand(true);}} onFollow={()=>{setOverview(false);setHand(false);}} target={target} nextStage={save.coreComplete?6:nextStage} recovered={save.evidence.length} coreComplete={save.coreComplete} reduced={reducedMotion} direction={direction} overview={overview} hand={hand} reveal={reveal} onRevealEnd={()=>setReveal(null)} paused={!!modal} onSelect={pickDestination} onArrive={onArrive} onLeave={()=>setArrived(null)} onMoveStart={cancelMapWalk} walkTo={walkTo} onWalkEnd={id=>{const w=walkThen.current;if(w?.id===id){walkThen.current=null;w.then?.();}}}/>{!mapReady&&mapRecovery(false)}</>}</Suspense></MapEntryBoundary>
 <nav ref={labels} className="map-destination-labels" aria-label="공방 목적지"><MapPlay key={save.origin} demo={demo} recovered={save.evidence.length} nextStage={nextStage} coreComplete={save.coreComplete} reduced={reducedMotion} hits={save.mapHits} encounters={mapEncounters} isOpen={isOpen} onDestination={i=>pickDestination(i,true)} onWalk={walkMap} onRest={()=>setGuide(open=>!open)} onMessage={setToast}/>{worldDestinations.map((d,i)=><button key={d.id} className={`map-label ${!isOpen(i)?'locked':i<save.evidence.length?'restored':i===nextStage?'current':''} ${selectedStage===i&&target!==null?'selected':''}`} style={{'--x':`${d.labelX}px`,'--y':`${d.labelY}px`} as React.CSSProperties} aria-pressed={target===i} aria-label={`${d.name}${!isOpen(i)?' · 앞선 연구 기록 필요':i<save.evidence.length?' · 복구 완료':''}`} onClick={()=>pickDestination(i)}><span className="label-text"><b>{d.name}</b></span></button>)}</nav>
 </div><div className={`map-goal ${reveal!==null?'reveal':''}`} role="status"><b>{reveal!==null?restored[reveal][1]:save.coreComplete?'공방 마을 복구 완료':'공방 탐험 지도'}</b></div>
 <div ref={guideAnchor} className="map-guide"><button aria-label="모루의 길 안내" aria-expanded={guide} aria-controls="map-moru-hint" onClick={()=>{cancelMapWalk();setGuide(!guide);}}><span aria-hidden="true">…</span></button><div id="map-moru-hint" className="map-guide-bubble" role="status" hidden={!guide}>{foe!==undefined?`${worldDestinations[foe].name} 옆에 재료 바꿔치기 봇이 나타났어요. 아래 단추로 세 번 물리치면 성취 카드를 받아요.`:save.coreComplete?'모든 공방이 깨어났어요! 다른 재료로 다시 발명해 볼까요?':`다음은 ${worldDestinations[nextStage].name}${(worldDestinations[nextStage].name.charCodeAt(worldDestinations[nextStage].name.length-1)-0xac00)%28?'이에요':'예요'}. 오른쪽 아래의 활동 시작 버튼을 누르면 연구원이 걸어가서 실험을 시작해요.`}</div></div>
 <div className="map-next-stack">
 <div className="map-tools"><button data-map-hand="" aria-label={hand&&!overview?'연구원 따라 보기':'손으로 둘러보기'} aria-pressed={hand&&!overview} onClick={()=>{cancelMapWalk();setGuide(false);setOverview(false);setHand(overview||!hand);}}><Icon name='hand'/></button><button aria-label={overview?'이전 지도 보기로 돌아가기':'지도 한눈에 보기'} aria-pressed={overview} onClick={()=>{cancelMapWalk();setGuide(false);setOverview(!overview);}}><Icon name='map'/></button></div>
 {arrived!==null&&arrived<5&&isOpen(arrived)&&<button className="secondary map-briefing-action" onClick={()=>enter(arrived)}>의뢰 이야기 보기</button>}
 {foe!==undefined&&<button className={`primary map-foe-action ${reveal===null&&!reducedMotion?'map-next-cue':''}`} disabled={reveal!==null} onClick={()=>walkToFoe(foe,walkMap)}><span>악당 물리치고 카드 받기 {save.mapHits[mapEncounterIds[foe]]??0}/3</span><Icon name="next"/></button>}
 <button className={`primary map-next-action ${foe!==undefined?'is-quiet':!save.coreComplete&&reveal===null&&target===null&&arrived===null&&!reducedMotion?'map-next-cue':''}`}
  disabled={reveal!==null||mapWalking} aria-busy={reveal!==null||mapWalking}
  onClick={()=>arrived!==null&&isOpen(arrived)?enterStage(false,arrived):walkThenStart()}>
  {mapWalking?'이동 중…':<><span>{nextPlace} 활동 시작</span><Icon name="next"/></>}
 </button></div>
 </div></div>}
 {screen&&<>{isActivity?<>{activityHeading}{demoToolbar}</>:<div className="final-toprail">{activityHeading}{demoToolbar}</div>}
 <div className="stage-body">{isActivity?(Activity?<Activity key={`${demo}-${route}`} screen={screen.id as Screen} onFinish={finish} onConcept={()=>{setConceptAdvance(false);setModal('concept');}} onMessage={setToast}/>:<div className="loading" role="status">{activityFailed?<><p>실험 도구를 열지 못했어요.</p><button className="secondary" onClick={()=>location.reload()}>다시 열기</button></>:<>실험 도구를 준비하고 있어요…</>}</div>):<Suspense fallback={<div className="loading">연구 기록을 펼쳐요…</div>}><FinalPanels key={`${demo}-${phase}`} navigate={p=>navigate('S10',p)}/></Suspense>}</div>
</>}
 </main>
 {toast&&<div className="toast" role="status">{toast}<button aria-label="알림 닫기" onClick={()=>setToast('')}>×</button></div>}
 {modal==='settings'&&<SettingsDialog onClose={()=>setModal(null)} onStory={story} onEvidence={()=>setModal('evidence')} onReset={()=>setModal('reset')} onMap={()=>navigate('world')} onFinal={p=>navigate('S10',p)} onFilm={kind=>{setModal(null);setFilm({kind});}}/>}
 {modal==='concept'&&screen&&<ConceptVideo screen={screen.id as Screen} onClose={()=>{setConceptAdvance(false);setModal(null);}} onContinue={conceptAdvance?continueAfterConcept:undefined} continueLabel={screen.next!=='world'?'다음 활동으로':practice?'공방 지도로':'복구 보상 받기'}/>}
 {modal&&modal!=='settings'&&modal!=='concept'&&<Modal key={modal} title={modalTitle} className={`modal-${modal}${npcDialoguePilot?' workshop-stage':''}`} onClose={()=>setModal(null)}>
 {modal==='story'&&<><h2>{storyPage.title}</h2><div className="mission-dialogue"><img src={portrait(storyPage.npc)} alt={storyPage.name}/><p>{storyPage.text}</p></div><NpcVoice key={storyPage.voice} voice={storyPage.voice} autoPlay={storyStep>0} muted={voiceOff(save.settings)} offNote={save.settings.muted&&save.settings.voice?'위의 소리 버튼으로 소리를 켜면 안내 음성을 들을 수 있어요.':'설정에서 목소리를 켜면 안내 음성을 들을 수 있어요.'}/><button className="primary full" onClick={()=>navigate('world')}>모루와 공방으로 출발! →</button>{storyStep<openingStory.length-1&&<button className="text-action story-more" onClick={()=>setStoryStep(storyStep+1)}>이야기 더 듣기 ({storyStep+2}/{openingStory.length})</button>}</>}
 {modal==='mission'&&<NpcDialogue key={stages[selectedStage].npc} npc={stages[selectedStage].npc} name={npcNames[selectedStage]} lines={missions[selectedStage]} kind="mission" muted={voiceOff(save.settings)} reducedMotion={save.settings.reducedMotion}><button className="primary" onClick={()=>enterStage()}>{save.completedScreens.includes(stages[selectedStage].screens[0] as Screen)?'두 번째 활동 이어 하기':'첫 번째 활동 시작하기'} →</button>{!demo&&canPractice(save,selectedStage)?<button className="secondary" onClick={startPractice}>다시 실험하기 ↻</button>:(demo||save.completedScreens.includes(stages[selectedStage].screens[0] as Screen))&&<button className="secondary" onClick={()=>enterStage(true)}>첫 번째 활동 다시 관찰하기</button>}</NpcDialogue>}
 {modal==='reward'&&stage&&<NpcDialogue npc={stage.npc} name={npcNames[stage.id-1]} lines={[restored[stage.id-1].join(' ')]} kind="reward" muted={voiceOff(save.settings)} reducedMotion={save.settings.reducedMotion} detail={<><strong>{stage.name} 복구 완료!</strong><span>{evidenceNames[stage.id-1]} · 복구 {progress}%</span></>}><button className="primary" onClick={()=>navigate('world')}>달라진 공방 보러 가기 →</button></NpcDialogue>}
 {modal==='evidence'&&<><h2>나의 연구 수첩</h2><div className="notebook-stages">{evidenceNames.map((name,i)=><div className={save.evidence.some(e=>e.id===`E0${i+1}`)?'earned':''} key={name}><b>0{i+1}</b><span>{name}</span><small>{save.evidence.some(e=>e.id===`E0${i+1}`)?'획득 ✓':'아직 조사 중'}</small></div>)}</div><h3>처음 예상과 지금 생각</h3><div className="observation-list">{(['S05','S06'] as const).map(id=>save.predictions[id]&&<article key={id}><b>{id==='S05'?'고체의 모양':'물의 모양과 양'}</b><span>처음: {save.initialPredictions[id]?(id==='S05'?(save.initialPredictions[id]==='same'?'모양·크기 그대로':'용기 따라 바뀜'):(save.initialPredictions[id]==='same'?'모양만 바뀌고 양은 같음':'모양·양 모두 바뀜')):'이전 기록이라 확인 불가'}<br/>지금: {id==='S05'?(save.predictions[id]==='same'?'모양·크기 그대로':'용기 따라 바뀜'):(save.predictions[id]==='same'?'모양만 바뀌고 양은 같음':'모양·양 모두 바뀜')}</span></article>)}{!save.predictions.S05&&!save.predictions.S06&&<p>상태 실험실에서 예상하면 생각의 변화가 여기에 남아요.</p>}</div><h3>직접 남긴 관찰 · {save.observations.length}개</h3><div className="observation-list">{save.observations.map(o=><article key={o.id}><b>{shortNames[o.sampleId]}</b><span>{o.result}</span></article>)}{!save.observations.length&&<p>성질 시험실에서 직접 실험하면 관찰 카드가 모여요.</p>}</div>{save.completionArchive.length>0&&<p>완료한 연구 기록 {save.completionArchive.length}회 보관 중</p>}</>}
 {modal==='reset'&&<><span className="eyebrow">새로운 발견</span><h2>연구 기록을 초기화할까요?</h2><p>이 브라우저의 별명·미션 진행·연구 기록·발명 설계·인증서 기록이 지워져요. 소리 설정은 남아요.</p><div className="modal-actions"><button data-initial-focus="true" className="secondary" onClick={()=>setModal('settings')}>취소</button><button className="danger-action" onClick={()=>{dispatch({type:'reset'});clearMapExtras();forgetFilms();history.current=[];setModal(null);}}>기록 지우기</button></div></>}
{/* 2026-11-22 첫 화면 「새로 시작」: 기록을 지운 뒤 처음 시작과 같은 흐름(인트로 영상 → 첫 활동). */}
{modal==='restart'&&<><span className="eyebrow">새로운 발견</span><h2>기존 탐구 기록을 지우고 새로 시작할까요?</h2><p>이 브라우저의 별명·미션 진행·연구 기록·발명 설계·인증서 기록이 지워져요. 소리 설정은 남아요.</p><div className="modal-actions"><button data-initial-focus="true" className="secondary" onClick={()=>setModal(null)}>취소</button><button className="danger-action" onClick={()=>{dispatch({type:'reset'});clearMapExtras();forgetFilms();history.current=[];setModal(null);setFilm({kind:'intro',then:()=>{focusActivity.current=true;navigate(stages[0].screens[0] as Screen);}});}}>기록 지우고 시작</button></div></>}
 </Modal>}
 {film&&<StoryFilm key={film.kind} kind={film.kind} onDone={()=>{const then=film.then;setFilm(null);then?.();}}/>}
 </div>;
}



