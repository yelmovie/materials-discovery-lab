import {useEffect,useRef,useState} from 'react';
import './map-play.css';
import {roadNodes,worldDestinations,type MapPoint} from './domain/worldMap';
import {mapEncounterIds} from './domain/model';
import {ownedRewardCards,preloadRewardArt} from './reward-card-set';
import {playSound} from './services/audio';
import {mapScene,setMapNodes,mapAbilities,readMapExtras,writeMapExtras,clearMapExtras,type MapExtras as Extras,type MapNodeView} from './map-scene';
export {clearMapExtras};

const art=(name:string)=>`/assets/map-play/${name}.webp`;
// Where each map villain waits (map-villain-content approaches), and the plaza rest spot.
const villainRoads=['north9','ne4','dock2','se4','sw4','south1'];
/** i번째 공방 옆 악당에게 걸어가서 도착하면 한 번 공격한다(지도 점과 아래 큰 단추가 같이 쓴다). 걷는 동안엔 공격 대상이 비어 있어 다음 프레임을 기다린다. */
export const walkToFoe=(i:number,walk:(point:MapPoint,then?:()=>void)=>void)=>walk(roadNodes[villainRoads[i]],()=>setTimeout(()=>document.querySelector<HTMLButtonElement>('.map-encounter-attack')?.click(),80));
const restRoad='ringEast2',trophySpot={x:626,y:640};
const FX_MS=1900;
// Effects and their sparkle sit beside the walker, not on top of them.
const beside=(p:MapPoint)=>({x:p.x+54,y:p.y-2});

interface Props {
 demo:boolean;recovered:number;nextStage:number;coreComplete:boolean;reduced:boolean;hits:Record<string,number>;encounters:string[];
 isOpen:(i:number)=>boolean;onDestination:(i:number)=>void;onWalk:(point:MapPoint,then?:()=>void)=>void;onRest:()=>void;onMessage:(text:string)=>void;
}
const at=(p:MapPoint,size:number)=>({'--x':`${p.x}px`,'--y':`${p.y}px`,'--size':`${size}px`}) as React.CSSProperties;
const josa=(w:string)=>(w.charCodeAt(w.length-1)-0xac00)%28>0?'을':'를';
let fxSeq=0;

/** Tap-to-walk nodes, the material ability bar and the album trophy. The canvas draws the medals (so the walker stands on them);
 * this layer holds their buttons, the ability effects and the bar. */
export function MapPlay(p:Props){
 const [extras,setExtras]=useState(()=>readMapExtras(p.demo)),[fx,setFx]=useState<{k:number;key:number}|null>(null);
 const timer=useRef(0);
 useEffect(()=>()=>{clearTimeout(timer.current);setMapNodes([]);},[]);
 const update=(next:Extras)=>{setExtras(next);writeMapExtras(p.demo,next);};
 const unlocked=(k:number)=>k<p.recovered;
 const used=extras.used.filter(unlocked),found=extras.found.filter(k=>used.includes(k));
 const allCards=ownedRewardCards(p.hits).every(Boolean);
 useEffect(()=>{if(allCards&&!extras.decor)update({...extras,decor:true});},[allCards]);// eslint-disable-line react-hooks/exhaustive-deps
 function play(k:number){
  clearTimeout(timer.current);setFx({k,key:++fxSeq});playSound(mapAbilities[k].sound);
  if(mapAbilities[k].id==='rubber'&&!p.reduced)mapScene.fx={kind:'rubber',...mapAbilities[k].at,id:fxSeq};
  const done=()=>{setFx(null);const fresh=readMapExtras(p.demo);if(!fresh.used.includes(k))update({...fresh,used:[...fresh.used,k]});};
  if(p.reduced)done();else timer.current=window.setTimeout(done,FX_MS);
 }
 function useAbility(k:number){
  if(!unlocked(k)){p.onMessage(`${worldDestinations[k].name}${josa(worldDestinations[k].name)} 복구하면 이 능력이 열려요.`);return;}
  p.onWalk(mapAbilities[k].at,()=>play(k));
 }
 // 능력을 쓰기 전에는 길 밖 반짝이에 닿을 수 없다: 막힌 까닭만 말하고 걷지 않는다.
 function collect(k:number){
  if(!used.includes(k)){p.onMessage(mapAbilities[k].blocked);return;}
  p.onWalk(mapAbilities[k].hidden,()=>{const fresh=readMapExtras(p.demo);if(fresh.found.includes(k))return;update({...fresh,found:[...fresh.found,k]});playSound('open-shine');});
 }
 const foes=p.encounters.filter(id=>(p.hits[id]??0)<3).map(id=>mapEncounterIds.indexOf(id as typeof mapEncounterIds[number])).filter(i=>i>=0);
 const waiting=p.encounters.filter(id=>(p.hits[id]??0)<3).join();
 useEffect(()=>{if(waiting)preloadRewardArt(waiting.split(','));},[waiting]);
 const places=worldDestinations.map((d,i)=>{const open=p.isOpen(i),done=i===5?p.coreComplete:i<p.recovered;return {d,i,state:(done?'done':!open?'locked':i===p.nextStage||i===5?'current':'open') as MapNodeView['state']};});
 const gems=mapAbilities.map((_,k)=>k).filter(k=>unlocked(k)&&!found.includes(k));
 const nodes:MapNodeView[]=[
  ...places.map(({d,i,state})=>({id:d.id,x:d.x,y:d.y,kind:(i===5?'core':'place') as MapNodeView['kind'],state,road:d.node})),
  ...foes.map(i=>({id:`foe-${i}`,...roadNodes[villainRoads[i]],kind:'foe' as const,state:'open' as const,road:villainRoads[i]})),
  {id:'rest',...roadNodes[restRoad],kind:'rest',state:'open',road:restRoad},
  ...mapAbilities.map((a,k)=>({id:`chest-${k}`,...a.at,kind:'chest' as const,state:(!unlocked(k)?'locked':found.includes(k)?'done':'open') as MapNodeView['state'],road:a.road})),
  ...gems.map(k=>({id:`gem-${k}`,...mapAbilities[k].hidden,kind:'gem' as const,state:(used.includes(k)?'open':'locked') as MapNodeView['state']})),
  ...(allCards?[{id:'trophy',...trophySpot,kind:'trophy' as const,state:'open' as const}]:[]),
 ];
 const key=JSON.stringify(nodes);
 useEffect(()=>setMapNodes(nodes),[key]);// eslint-disable-line react-hooks/exhaustive-deps
 const ability=fx?mapAbilities[fx.k]:null;
 return <>
  {places.map(({d,i,state})=><button key={d.id} type="button" className="map-node" data-node="place" data-state={state} style={at(d,i===5?84:80)} aria-label={`${d.name}로 가기${state==='done'?' · 복구 완료':state==='locked'?' · 앞선 연구 기록 필요':''}`} onClick={()=>p.onDestination(i)}/>)}
  {foes.map(i=><button key={`foe-${i}`} type="button" className="map-node" data-node="foe" style={at(roadNodes[villainRoads[i]],60)} aria-label={`${worldDestinations[i].name} 근처의 재료 바꿔치기 봇에게 가기`} onClick={()=>walkToFoe(i,p.onWalk)}/>)}
  <button type="button" className="map-node" data-node="rest" style={at(roadNodes[restRoad],68)} aria-label="쉼터에서 모루의 길 안내 듣기" onClick={()=>p.onWalk(roadNodes[restRoad],p.onRest)}/>
  {mapAbilities.map((a,k)=><button key={a.id} type="button" className="map-node" data-node="chest" data-state={!unlocked(k)?'locked':found.includes(k)?'done':'open'} style={at(a.at,70)} aria-label={`능력 자리: ${a.name}${!unlocked(k)?' · 잠김':found.includes(k)?' · 반짝이 찾음':''}`} onClick={()=>useAbility(k)}/>)}
  {gems.map(k=><button key={`gem-${k}`} type="button" className="map-node is-gem" data-node="gem" data-state={used.includes(k)?'open':'locked'} style={at(mapAbilities[k].hidden,44)} aria-label={used.includes(k)?'숨은 반짝이 줍기':'닿지 않는 반짝이 · 막힌 까닭 듣기'} onClick={()=>collect(k)}/>)}
  {ability&&ability.id!=='rubber'&&<span key={fx!.key} className={`map-ability-fx fx-${ability.id}`} style={at(ability.id==='umbrella'?ability.at:beside(ability.at),0)} aria-hidden="true">{fxParts(ability.id)}</span>}
  <div className="map-ability-bar" role="group" aria-label={`재료 능력 · 숨은 반짝이 ${found.length}/${mapAbilities.length}`}>
   {mapAbilities.map((a,k)=><button key={a.id} type="button" className={`map-ability ${!unlocked(k)?'is-locked':used.includes(k)?'is-used':'is-ready'} ${fx?.k===k?'is-playing':''}`} aria-label={`${a.name}${!unlocked(k)?' · 잠김':used.includes(k)?' · 사용함':''}`} aria-disabled={!unlocked(k)} title={a.name.split(' · ')[0]} onClick={()=>useAbility(k)}><img src={art(`ability-${a.id}`)} alt=""/>{!unlocked(k)&&<img className="map-ability-badge" src={art('badge-lock')} alt=""/>}{found.includes(k)&&<img className="map-ability-badge" src={art('gem')} alt=""/>}</button>)}
   <span className="map-gem-count" aria-hidden="true"><img src={art('gem')} alt=""/>{found.length}/{mapAbilities.length}</span>
  </div>
  <span className="sr-only" role="status">{ability?ability.name.split(' · ')[0]:''}</span>
 </>;
}

const img=(name:string,cls:string)=><img className={cls} src={art(name)} alt=""/>;
const shine=<>{img('rays','fx-rays')}{img('sparkle','fx-spark s1')}{img('sparkle','fx-spark s2')}{img('sparkle','fx-spark s3')}</>;
function fxParts(id:string){
 switch(id){
  case 'umbrella':return <>{img('prop-umbrella','fx-prop')}{shine}</>;
  case 'glass':return <>{img('gem','fx-gem')}{img('prop-glass','fx-prop fx-after')}{img('prop-wood','fx-prop fx-before')}{shine}</>;
  case 'water':return <>{img('prop-basin-empty','fx-prop fx-basin fx-after')}{img('prop-basin-full','fx-prop fx-basin fx-before')}{img('prop-jar-empty','fx-prop fx-jar fx-before')}{img('prop-jar-full','fx-prop fx-jar fx-after')}{img('gem','fx-gem')}{shine}</>;
  default:return <>{img('gem','fx-gem')}{img('prop-pouch-flat','fx-prop fx-before')}{img('prop-pouch-full','fx-prop fx-after')}{shine}</>;
 }
}
