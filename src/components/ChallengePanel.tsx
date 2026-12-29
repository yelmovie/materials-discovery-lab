import {useEffect,useLayoutEffect,useMemo,useRef,useState,type CSSProperties} from 'react';
import './parts-board.css';
import {useGame} from '../state/GameContext';
import {challengesFor,correctChallenge,helpFor,shuffled} from '../domain/challenges';
import {npcNames,type Screen} from '../domain/model';
import {DragBoard} from './DragBoard';
import {MissionBurst} from './MissionBurst';
import {MarbleLab} from './MarbleLab';
import {HandsOnLab,handsOnIds,SQUEEGEE} from './HandsOnLab';
import {Modal} from './Modal';
import './challenge-panel.css';
import './sequence-board.css';
import {playSound} from '../services/audio';

// 2026-11-21 S01-c: 글자 카드 대신 연필 그림 조각을 끌어 놓는다(scripts/prepare-pencil-parts.mjs).
// 조각은 연필 순서(심·몸통·띠·지우개)로 붙어 있다가 갈라진다. 폭은 원본 조각 폭(372·1022·233·293) 비율로 줄 전체의 89.5%, 틈은 3.5%씩.
// join은 붙은 모습으로 당기는 거리(자기 폭 기준). 심은 몸통 뒤(z 0)로 들어가 뾰족한 끝만 몸통 끝 구멍으로 나온다.
const PENCIL_PARTS = [
 {id:'lead',src:'/assets/generated/pencil/pencil4-lead.webp',basis:'17.34%',join:'131.1%',z:0},
 {id:'body',src:'/assets/generated/pencil/pencil4-body.webp',basis:'47.64%',join:'7.35%'},
 {id:'band',src:'/assets/generated/pencil/pencil4-band.webp',basis:'10.86%',join:'0%'},
 {id:'eraser',src:'/assets/generated/pencil/pencil4-eraser.webp',basis:'13.66%',join:'-25.6%'},
];
const PART_ART:Record<string,Record<string,(typeof PENCIL_PARTS)[number]>>={
 'S01-c':Object.fromEntries(PENCIL_PARTS.map(part=>[part.id,part])),
};

function PencilHero(){
 return <div className="challenge-hero challenge-pencil" role="img" aria-label="예시 연필: 뾰족한 심, 긴 몸통, 띠, 끝의 지우개">
  <div className="challenge-pencil-parts">
   {PENCIL_PARTS.map(part=><img key={part.id} src={part.src} alt="" draggable={false}
    style={{width:part.basis,transform:`translateX(${part.join})`,zIndex:part.z??1}}/>)}
  </div>
 </div>;
}
// 2026-11-21 그림 카드: 이름만 있던 분류 카드에 그림을 얹는다(scripts/prepare-picture-cards.mjs). 순서는 섞인 그대로, 정답·채점은 그대로.
const CARD_ART:Record<string,Record<string,string>>={
 'S02-a':{umbrella:'/assets/generated/umbrella.webp',wood:'/assets/generated/cards/material-wood.webp',cup:'/assets/generated/cards/cup.webp',metal:'/assets/generated/cards/material-metal.webp'},
 'S05-c':{stone:'/assets/generated/cards/stone.webp',milk:'/assets/generated/cards/milk.webp',block:'/assets/generated/cards/material-wood.webp',juice:'/assets/generated/cards/juice.webp'},
 'S09-d':{bottle:'/assets/generated/cannon/bottle.webp',water:'/assets/generated/cards/raindrop.webp',air:'/assets/generated/air-pump.webp'},
};
// 고르기 문제의 보기에도 그림을 함께(글 + 그림). 보기 글은 그대로.
const CHOICE_ART:Record<string,Record<string,string>>={
 'S02-c':{clip:'/assets/generated/cards/clip.webp',nail:'/assets/generated/cards/nail.webp',chopsticks:'/assets/generated/cards/chopsticks.webp',gloves:'/assets/generated/cards/gloves.webp'},
 // 2026-12-01: 공기가 자리를 차지하는 예와 아닌 예(references/generated/cards-20261201).
 'S07-c':{balloon:'/assets/generated/cards/balloon.webp',bottle:'/assets/generated/cards/bottle.webp',ice:'/assets/generated/cards/ice.webp',stone:'/assets/generated/cards/stone-water.webp'},
};
// 문제 옆 큰 그림(고르기 문제). 없으면 공방 의뢰 그림을 크게 쓴다. 분류 문제는 카드 자체가 그림이라 옆 그림을 두지 않는다.
// 2026-12-01: 공방 공통 그림 대신 그 문제의 대상 그림(같은 재료 두 방울, 넓은 그릇과 길쭉한 컵, 모래 더미, 물속의 거꾸로 선 컵, 비옷).
const HERO_ART:Record<string,string>={'S01-e':SQUEEGEE+'blade.webp','S04-c':'/assets/generated/cards/boots.webp',
 'S03-a':'/assets/generated/cards/fair-drop.webp','S06-a':'/assets/generated/cards/water-height.webp','S06-b':'/assets/generated/sand-observation.webp','S07-a':'/assets/generated/cards/cup-tissue.webp','S07-c':'/assets/generated/cards/cup-tissue.webp','S08-a':'/assets/generated/cards/cup-tissue.webp','S09-e':'/assets/generated/cannon/water-cannon.webp','S10-d':'/assets/generated/cards/bicycle.webp'};
// 2026-12-09 차례로 놓기 카드 그림(S08-a): 물통 속 거꾸로 든 컵의 세 장면(2026-12-11 구멍 대신 컵을 살짝 기울인다. tilt = 입구 가운데를 축으로 돈 각도). 새 그림 파일 없이 SVG로 그린다(level = 컵 속 물 높이 y, 36이 가득).
// 보기 id에 그림이 없으면 글만 있는 카드가 된다.
const cupScene=(level:number,wet:boolean,extra:string,tilt=0)=>{const dx=(level-36)*14/61;return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100"><rect width="160" height="100" rx="10" fill="#93d4ed"/><path d="M0 10a10 10 0 0 1 10-10h140a10 10 0 0 1 10 10v-3H0z" fill="#eef9fd"/><path d="M0 8q20-3 40 0t40 0 40 0 40 0" fill="none" stroke="#fff" stroke-width="2.5"/>
<g transform="rotate(${tilt} 80 97)"><path d="M50 36h60l14 61H36z" fill="#fafdff"/><path d="M${50-dx} ${level}h${60+2*dx}L124 97H36z" fill="#3f9dcc"/>
<path d="M63 54q0-11 10-8 6-8 13-1 10-3 10 7 6 7-5 10-5 ${wet?13:5}-13 ${wet?6:1}-9 ${wet?9:4}-13-4-7-5-2-9z" fill="${wet?'#a9d3e8':'#fff'}" stroke="${wet?'#1f6f99':'#8fa3ae'}" stroke-width="2" stroke-linejoin="round"/>
<path d="M50 36h60l14 61H36z" fill="none" stroke="#2a566f" stroke-width="3.5" stroke-linejoin="round"/><path d="M54 45l-9 40" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/></g>${extra}</svg>`);};
// 2026-12-11 차례로 놓기 카드 그림(S10-e): 마개를 막은 병, 펌프 공기, 관으로 나가는 물. level = 병 속 물 높이 y.
const bottleScene=(level:number,extra:string)=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100"><rect width="160" height="100" rx="10" fill="#f3e6cf"/><path d="M58 30h44v62H58z" fill="#f7fcff"/><path d="M58 ${level}h44v${92-level}H58z" fill="#3f9dcc"/><path d="M71 16h18v14H71z" fill="#c9433a" stroke="#6e2420" stroke-width="2.5"/><path d="M84 16V10h44v14" fill="none" stroke="#5f8a86" stroke-width="4" stroke-linecap="round"/><path d="M76 16V8H30v40" fill="none" stroke="#5f8a86" stroke-width="4" stroke-linecap="round"/><path d="M84 30v58" stroke="#5f8a86" stroke-width="3"/><path d="M58 30h44v62H58z" fill="none" stroke="#2a566f" stroke-width="3.5" stroke-linejoin="round"/><rect x="18" y="48" width="24" height="44" rx="5" fill="#4c9b93" stroke="#2a566f" stroke-width="2.5"/>${extra}</svg>`);
const SEQUENCE_ART:Record<string,Record<string,string>>={'S08-a':{
 open:cupScene(88,false,'<path d="M58 24q22-16 44 0" fill="none" stroke="#e2572b" stroke-width="5" stroke-linecap="round"/><path d="M50 16l8 9 4-12" fill="none" stroke="#e2572b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',-14),
 air:cupScene(72,false,'<g fill="#fff" stroke="#1f6f99" stroke-width="2"><circle cx="128" cy="80" r="5"/><circle cx="133" cy="64" r="4.5"/><circle cx="128" cy="47" r="4"/><circle cx="134" cy="31" r="3.5"/><circle cx="130" cy="16" r="3"/></g>',-14),
 water:cupScene(36,true,'<path d="M80 92V74m-8 9 8-10 8 10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M68 72q-4 6 0 8 4-2 0-8zM93 71q-4 6 0 8 4-2 0-8z" fill="#fff"/>'),
},'S10-e':{
 pump:bottleScene(44,'<path d="M30 40V26m-7 8 7-8 7 8" fill="none" stroke="#e2572b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><g fill="#fff" stroke="#1f6f99" stroke-width="2"><circle cx="52" cy="8" r="4"/><circle cx="64" cy="8" r="3.5"/></g>'),
 top:bottleScene(58,'<g fill="#fff" stroke="#1f6f99" stroke-width="2"><circle cx="66" cy="40" r="5"/><circle cx="78" cy="36" r="4"/><circle cx="93" cy="42" r="5"/><circle cx="70" cy="51" r="3.5"/><circle cx="96" cy="52" r="3"/></g>'),
 out:bottleScene(72,'<g fill="#fff" stroke="#1f6f99" stroke-width="2"><circle cx="66" cy="42" r="5"/><circle cx="80" cy="56" r="5"/><circle cx="93" cy="44" r="5"/><circle cx="72" cy="62" r="3.5"/></g><path d="M130 24q14 6 22 26" fill="none" stroke="#3f9dcc" stroke-width="7" stroke-linecap="round"/><path d="M146 60q-4 6 0 8 4-2 0-8zM154 52q-4 6 0 8 4-2 0-8z" fill="#3f9dcc"/>'),
}};
// 나누기 문제의 제목 옆 그림(없으면 공방 의뢰 그림).
const TITLE_ART:Record<string,string>={'S09-d':'/assets/generated/cannon/water-cannon.webp'};
export interface ChallengeControls {label:string;enabled:boolean;action:()=>void;cue?:string;awaitingWrapUp:boolean;replaying?:boolean}
// 2026-12-26 틀리면 그 의뢰는 「1 탐구」를 다시 볼 때까지 닫힌다(shut, Activities가 탐구를 열면 푼다). 처음에 맞히면 달라지는 것이 없다.
// memory: 탐구를 다녀오면 이 화면이 새로 그려지므로, 틀린 횟수와 골라 본 보기는 Activities에 남긴다(저장하지 않는다). 다 마친 뒤 다시 도전은 잠그지 않는다.
export type ChallengeMemory=Record<string,{misses:number;tried:string[];answer?:string[];given?:string[]}>;
export function ChallengePanel({screen,onControlsChange,shut=false,onShut,memory}:{screen:Screen;onControlsChange?:(controls:ChallengeControls)=>void;shut?:boolean;onShut?:()=>void;memory?:ChallengeMemory}){
 const {save,dispatch}=useGame();const list=challengesFor(screen),done=list.filter(c=>save.challengeResults.some(r=>r.id===c.id));
 const [celebrate,setCelebrate]=useState<string|null>(null),[answer,setAnswer]=useState<string[]>([]),[feedback,setFeedback]=useState(''),[wrong,setWrong]=useState(false),[tried,setTried]=useState(false),[briefed,setBriefed]=useState(false);
 // How often this question was missed, the wrong choices crossed out so far, and what was put in place for the learner (helpFor).
 const [misses,setMisses]=useState(0),[struck,setStruck]=useState<string[]>([]),[given,setGiven]=useState<string[]>([]);const wrongTried=useRef<string[]>([]),feedbackBox=useRef<HTMLDivElement>(null),missAt=useRef(0);
 // F5 bonus round: a finished stage's requests can be played again in a new order. No result or card is given again;
 // solving one without any help marks it with a star in the 성취 기록 (reduceSave 'replay').
 const [replay,setReplay]=useState<number|null>(null),[round,setRound]=useState(0),[stars,setStars]=useState(0);
 const current=replay!==null?list[replay]:list.find(c=>c.id===celebrate)??list.find(c=>!done.includes(c));
 // S05-a는 쇠구슬을 직접 옮겨 본 뒤에 문제가 나온다. 실험 여부는 화면 상태로만 둔다(저장 형식 그대로).
 const marbleLab=current?.id==='S05-a',labPending=marbleLab&&!tried&&!celebrate;
 // S01-d·S06-a·S09-e는 손으로 해 본 행동이 곧 답이다(HandsOnLab). 글 보기는 띄우지 않는다.
 const handsOn=!!current&&(handsOnIds as readonly string[]).includes(current.id);
 const closed=shut&&replay===null&&!celebrate;
 const art=current?PART_ART[current.id]:undefined,cards=current?CARD_ART[current.id]:undefined;
 const picture=(id:string)=>art?.[id]?.src??cards?.[id];
 const options=useMemo(()=>{if(!current)return [];if(art)return Object.keys(art).map(id=>current.options.find(o=>o.id===id)!).filter(Boolean);const mixed=shuffled(current.options,save.design.attemptId+current.id+(replay!==null?'r'+round:''));
  // 차례 카드가 처음부터 정답 차례로 놓여 있으면 한 칸 밀어 둔다.
  if(current.mode==='sequence'&&mixed.every((o,i)=>o.id===current.answer[i]))mixed.push(mixed.shift()!);return mixed;},[current?.id,save.design.attemptId,replay!==null&&round]);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
 useEffect(()=>{const m=current&&replay===null?memory?.[current.id]:undefined;setAnswer(m?.answer??[]);setFeedback('');setWrong(false);setMisses(m?.misses??0);setStruck(!m||!current?[]:current.mode==='choice'?helpFor(current,m.misses,m.tried).struck:current.mode==='multi'&&m.misses>=2?m.tried:[]);setGiven(m?.given??[]);wrongTried.current=m?.tried??[];},[current?.id]);
 // A hint under a tall board must not stay cut off below the card's edge.
 useEffect(()=>{if(feedback)feedbackBox.current?.scrollIntoView({block:'nearest'});},[feedback]);
 const complete=(c:typeof current,a:string[])=>!!c&&(c.mode==='choice'?a.length===1:c.mode==='multi'?a.length===c.answer.length:a.length===c.options.length);
 // Keep these explanations visible until the learner presses Next.
 const manualAdvance=screen==='S01'||screen==='S02'||screen==='S06';
 function succeed(a:string[],missed=misses){if(!current)return;if(replay!==null){dispatch({type:'replay',id:current.id,misses:missed});if(!missed)setStars(n=>n+1);setAnswer(a);setCelebrate(current.id);setWrong(false);setFeedback((missed?'':'★ 도움 없이 해냈어요! ')+current.success);playSound(missed?'success':'deliver');return;}dispatch({type:'challenge',id:current.id,answer:a,misses:missed});setAnswer(a);setCelebrate(current.id);setWrong(false);setFeedback(current.success);playSound('success');const last=done.length+1>=list.length;if(!last&&!manualAdvance){if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(advance,save.settings.reducedMotion?900:2200);}}
 function check(a:string[]){if(!current||celebrate)return;if(correctChallenge(current,a)){succeed(a);return;}
  // Wrong: no penalty. The help grows with each miss and never names the answer outright.
  const n=misses+1,right=a.filter(x=>current.answer.includes(x)),bad=a.filter(x=>!current.answer.includes(x));
  wrongTried.current=[...new Set([...wrongTried.current,...bad])];
  const help=helpFor(current,n,wrongTried.current,a);
  setMisses(n);setWrong(true);setFeedback(help.text);missAt.current=Date.now();playSound(n>=3?'hint':'retry');
  const close=(kept:string[]=[],keptGiven:string[]=[])=>{if(replay!==null)return;if(memory)memory[current.id]={misses:n,tried:wrongTried.current,answer:kept,given:keptGiven};onShut?.();};
  if(current.mode==='choice'){setStruck(help.struck);close();return;}
  // From the second miss the wrong picks are taken back (cards return to the tray) and the right ones stay.
  // From the second, right picks stay and wrong ones return; nothing the learner has not placed is put in for them.
  let next=a,locked:string[]=[];
  // 차례 카드: 제자리에 놓인 카드는 칸에 남고 나머지는 카드 모음으로 돌아간다(빈 칸은 '').
  if(current.mode==='sequence'){locked=help.given;next=current.answer.map((id,i)=>a[i]===id||locked[i]===id?id:'');}
  else if(current.mode==='multi'){setStruck(n>=2?wrongTried.current:[]);locked=n>=3&&!right.length?help.given:[];next=n>=2?[...right,...locked]:[];}
  else if(n>=2){locked=help.given;next=[...right.filter(x=>!locked.some(g=>g.split(':')[0]===x.split(':')[0])),...locked];}
  setGiven(locked);
  if(correctChallenge(current,next))succeed(next,n);else{setAnswer(next);close(current.mode==='classify'&&n<2?[]:next,locked);}
 }
 function select(id:string){if(!current||celebrate||closed||struck.includes(id)||given.includes(id)&&current.mode!=='choice')return;
  // 틀린 뒤 도움말이 뜨면 보기가 위로 밀린다. 같은 자리를 연달아 두드린 손가락이 다른 보기를 고르지 않게 잠깐 받지 않는다.
  if(Date.now()-missAt.current<450)return;playSound('select');const next=current.mode==='choice'?[id]:answer.includes(id)?answer.filter(x=>x!==id):[...answer,id];setAnswer(next);setFeedback('');setWrong(false);if(complete(current,next))check(next);}
 function place(id:string,group:string){if(!current||celebrate||closed)return;const next=answer.filter(x=>!x.startsWith(id+':')).concat(id+':'+group);setAnswer(next);setFeedback('');setWrong(false);if(complete(current,next))check(next);}
 // 차례로 놓기: answer는 칸 자리 그대로(빈 칸은 ''). 찬 칸에 놓으면 두 카드가 자리를 바꾸고, 카드 모음('tray')에 놓으면 칸에서 뺀다.
 function arrange(id:string,slot:string){if(!current||celebrate||closed||given.includes(id)||Date.now()-missAt.current<450)return;
  const next=current.options.map((_,i)=>answer[i]??''),from=next.indexOf(id),to=slot==='tray'?-1:Number(slot);if(from===to||given.includes(next[to]))return;
  if(from>=0)next[from]=to>=0?next[to]:'';if(to>=0)next[to]=id;setAnswer(next);setFeedback('');setWrong(false);if(next.every(Boolean))check(next);}
 function advance(){if(timer.current)clearTimeout(timer.current);timer.current=null;setCelebrate(null);setAnswer([]);setFeedback('');setWrong(false);}
 // How to answer is said once, in the activity footer's guide row.
 const instruction=!current?'':labPending?'쇠구슬을 끌어 넓은 그릇에 넣어요.':current.id==='S01-d'? '':handsOn&&!celebrate?'왼쪽 실험대에서 끌거나 눌러서 해 봐요.':current.mode==='choice'?'알맞은 것 하나를 골라요.':current.mode==='multi'?`맞는 것 ${current.answer.length}개를 골라요.`:current.mode==='sequence'?'카드를 끌어 차례대로 놓아요.':'카드를 끌어 칸에 놓아요.';
 const awaitingWrapUp=replay===null&&!!celebrate&&done.length===list.length;
 // During the replay round the footer button is the one way on (I1): next question, then back to the finished stage.
  // While a wrong-answer note is up it already says what to do, so the footer row stays empty (one line, not two).
 const cueNow=wrong&&feedback?'':instruction;
 useLayoutEffect(()=>{onControlsChange?.(replay!==null?{label:celebrate?(replay+1<list.length?'다음 문제':'다시 도전 마치기'):'답 고르기',enabled:!!celebrate,action:celebrate?nextReplay:()=>{},cue:cueNow,awaitingWrapUp:false,replaying:true}:{label:celebrate?(awaitingWrapUp?'적용 의뢰 마무리':'다음 의뢰로'):'답 고르기',enabled:!!celebrate,action:celebrate?advance:()=>{},cue:cueNow,awaitingWrapUp});},[current?.id,celebrate,awaitingWrapUp,onControlsChange,cueNow,replay]);
 function nextReplay(){const i=(replay??0)+1;advance();setReplay(i<list.length?i:null);}
 const stageIndex=Math.ceil(Number(screen.slice(1))/2)-1;
 if(!current)return <section className="transfer-workspace transfer-complete"><MissionBurst/><h2>{list.length===2?'두 의뢰를':'의뢰를 모두'} 해결했어요!</h2>
  {round>0&&<p className="replay-result" role="status">다시 도전: 도움 없이 {stars}/{list.length}개 해냈어요{stars===list.length?' ★':''}</p>}
  <button type="button" className="replay-start" onClick={()=>{setStars(0);setRound(n=>n+1);setReplay(0);}}>{round>0?'한 번 더 도전':'다시 도전하기'} · 도움 없이 풀면 ★</button></section>;
 const questArt=`/assets/generated/quests/quest-${Math.ceil(Number(screen.slice(1))/2)}.webp`;
 const pencilHero=current.id==='S01-a';
 const hero=current.mode==='classify'||current.mode==='sequence'||pencilHero||marbleLab||handsOn?undefined:HERO_ART[current.id]??questArt;
 const hasHero=pencilHero||marbleLab||handsOn||!!hero;
 // 2026-12-07 S02-a: 물체와 재료가 무엇인지 팝업으로 먼저 알려 준 뒤 문제를 푼다. 본 여부는 화면 상태로만 둔다(저장 형식 그대로).
 // 보기 카드(우산·컵·나무·금속)의 답을 미리 알려 주지 않게 예시는 다른 물체와 재료로 든다.
 const brief=current.id==='S02-a'&&!briefed&&!celebrate&&replay===null;
 return <section className={`transfer-workspace${hasHero?' has-hero':''}${closed?' is-shut':''}`} aria-labelledby="challenge-title">
  {brief&&<Modal title="물체와 재료" className="stage-detail-modal concept-brief" closeButton={false} onClose={()=>setBriefed(true)}><h2>물체와 재료</h2>
   <div className="concept-brief-cards">
    <article><b>물체</b><span aria-hidden="true"><img src="/assets/generated/cards/boots.webp" alt=""/><img src="/assets/generated/cards/balloon.webp" alt=""/></span><p>모양이 있고 공간을 차지하는 물건이에요.</p><small>예: 장화, 풍선</small></article>
    <article><b>재료</b><span aria-hidden="true"><img src="/assets/generated/cards/maker-rubber.webp" alt=""/><img src="/assets/generated/cards/material-cloth.webp" alt=""/></span><p>물체를 만드는 물질이에요.</p><small>예: 고무, 천</small></article>
   </div>
   <p>장화와 풍선을 만든 고무가 재료예요.</p>
   <button className="primary full" data-initial-focus onClick={()=>setBriefed(true)}>문제 풀기</button></Modal>}
  {pencilHero&&<PencilHero/>}
  {marbleLab&&<MarbleLab reduced={save.settings.reducedMotion} onDone={()=>setTried(true)}/>}
  {handsOn&&<HandsOnLab key={current.id+(replay!==null?'r'+round:'')} id={current.id} reduced={save.settings.reducedMotion} struck={struck} solved={!!celebrate} closed={closed} onTry={option=>{if(celebrate||closed)return;setAnswer([option]);setFeedback('');setWrong(false);check([option]);}}/>}
  {hero&&<img className="challenge-hero" src={hero} alt="" aria-hidden="true" onError={e=>{e.currentTarget.style.display='none';}}/>}
  <div className={`challenge-body${marbleLab&&!labPending?' marble-ready':''}`}>
  {replay===null&&celebrate&&done.length===list.length&&<MissionBurst label="의뢰 완료!"/>}
  <p className="replay-badge">{replay!==null?`다시 도전 ${replay+1}/${list.length}`:`${npcNames[stageIndex]}의 새 의뢰`}</p>
  <div className="challenge-heading">{!hasHero&&!art&&<img className="challenge-art" src={TITLE_ART[current.id]??questArt} alt="" aria-hidden="true" onError={e=>{e.currentTarget.style.display='none';}}/>}<div><h2 id="challenge-title">{current.title}</h2></div></div>
  {current.id==='S01-d'&&<img className="squeegee-example" src={SQUEEGEE+(wrong?'bar':'blade')+'.webp'} alt={wrong?'긴 막대를 끼운 물기 밀대':'빨간 날과 은색 막대가 달린 물기 밀대'} draggable={false}/>}
  {labPending?<p className="challenge-prompt marble-wait">쇠구슬을 옮기면 문제가 나와요.</p>:<>{/* Once a card task is solved its instruction is stale; the result and the evidence line say the rest. */}{!(celebrate&&(current.mode==='classify'||current.mode==='sequence'))&&<p className="challenge-prompt">{current.prompt}</p>}
  {current.mode==='classify'?<div className="challenge-classify" inert={closed||undefined}>{celebrate?<div className="classification-result" style={art||cards?{gridTemplateColumns:`repeat(${current.groups?.length??3},minmax(0,1fr))`}:undefined}>{current.groups?.map(g=><article key={g.id}><b>{g.label}</b>{(art||cards)&&<span className="drop-slot-art" aria-hidden="true">{options.filter(o=>answer.includes(o.id+':'+g.id)).map(o=><img key={o.id} src={picture(o.id)} alt=""/>)}</span>}<p>{options.filter(o=>answer.includes(o.id+':'+g.id)).map(o=>o.label).join(' · ')}</p></article>)}</div>:<DragBoard guide={!closed} label="카드를 알맞은 분류 칸으로 끌어 놓아. 눌러서 옮겨도 돼." variant={art?'parts':cards?'cards':undefined} tokens={options.map(o=>({id:o.id,label:o.label,placed:answer.some(a=>a.startsWith(o.id+':')),check:false,next:wrong&&answer.find(a=>!current.answer.includes(a))?.split(':')[0]===o.id,...(art?.[o.id]&&{image:art[o.id].src,style:{'--part-basis':art[o.id].basis,'--part-join':art[o.id].join,'--part-z':art[o.id].z??1} as CSSProperties}),...(cards?.[o.id]&&{image:cards[o.id]})}))} slots={current.groups?.map(g=>{const ids=options.filter(o=>answer.includes(o.id+':'+g.id));return {id:g.id,label:g.label,filled:ids.map(o=>o.label).join('\n'),cards:ids.map(o=>o.id)};})??[]} onPlace={place}/>}</div>
  :current.mode==='sequence'?<div className={`challenge-sequence${wrong?' is-wrong':''}${celebrate?' is-done':''}`} style={{'--seq-count':options.length} as CSSProperties} inert={!!celebrate||closed}>
   <DragBoard guide={!closed} variant="cards" label="카드를 끌어 1번 칸부터 차례대로 놓아요. 카드를 누른 뒤 칸을 눌러도 돼요." tokens={options.map((o,i)=>{const at=answer.indexOf(o.id);return {id:o.id,label:o.label,image:SEQUENCE_ART[current.id]?.[o.id],placed:at>=0,check:false,style:{'--seq-col':(at>=0?at:i)+1} as CSSProperties};})}
    slots={[...options.map((_,i)=>({id:String(i),label:`${i+1}번 칸`,filled:options.find(o=>o.id===answer[i])?.label,disabled:!!answer[i]&&given.includes(answer[i])})),{id:'tray',label:'카드 모음'}]} onPlace={arrange}/></div>
  :handsOn?(current.id!=='S01-d'&&!celebrate&&<p className="challenge-prompt marble-wait">왼쪽 실험대에서 직접 해 봐요.</p>):<div className={`challenge-options mode-${current.mode}`} role="group" aria-label="보기" inert={closed||undefined} data-next-action={!celebrate&&!closed||undefined}>{options.map(o=>{const index=answer.indexOf(o.id);const out=struck.includes(o.id)&&!celebrate;return <button key={o.id} className={`choice ${index>=0?'selected':''} ${index>=0&&wrong&&current.mode==='choice'?'is-wrong':''} ${out?'is-struck':''}`} aria-pressed={index>=0} disabled={!!celebrate||out} onClick={()=>select(o.id)}>{CHOICE_ART[current.id]?.[o.id]&&<img className="choice-art" src={CHOICE_ART[current.id][o.id]} alt="" aria-hidden="true" draggable={false}/>}<span>{o.label}</span>{(index>=0||out)&&<span aria-hidden="true">{out||wrong&&current.mode==='choice'?'✗':'✓'}</span>}</button>;})}</div>}</>}
  {current.mode==='sequence'&&<div className="sr-only" aria-live="polite">{answer.filter(Boolean).length}장을 칸에 놓았어요.</div>}
  {feedback&&<div ref={feedbackBox} className={`challenge-feedback ${celebrate?'success':wrong?'retry':''}`} role="status">{celebrate?'정답! ':wrong&&misses<3?'다시 생각해 봐: ':''}{feedback}</div>}
  </div>
 </section>;
}
