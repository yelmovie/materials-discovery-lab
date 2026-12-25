// 2026-11-30 활동 2: 점선으로만 그린 우산에 재료 카드(천·금속·나무)를 끌어다 놓으면 그 부분이 진짜 재료로 채워진다.
// 각 부분(<g data-drop-slot>)이 DragBoard의 놓을 자리라서, 끌어 놓기·카드 누른 뒤 부분 누르기·키보드가 모두 그림 위에서 된다.
import {partNames,type UmbrellaPart} from '../domain/model';
import './umbrella-blueprint.css';

const LEFT=36,RIGHT=364,EDGE=176,STEP=(RIGHT-LEFT)/6;
const tips=Array.from({length:7},(_,i)=>LEFT+i*STEP);
const canopy=`M${LEFT} ${EDGE}C50 90 130 44 200 44C270 44 350 90 ${RIGHT} ${EDGE}`+tips.slice(0,6).reverse().map(x=>`Q${x+STEP/2} 158 ${x} ${EDGE}`).join('')+'Z';
const ribs=tips.filter(x=>x!==200).map(x=>`M200 50Q${(x+200)/2} 72 ${x} ${EDGE}`).join('');
const handle='M200 298V318Q200 346 226 346Q252 346 252 320';
const tags:Record<UmbrellaPart,[number,number]>={canopy:[200,112],frame:[200,236],handle:[300,322]};

export function UmbrellaBlueprint({done,miss,picked,look,onPlace,onLook}:{done:UmbrellaPart[];miss:string;picked:string|null;look?:UmbrellaPart;onPlace:(part:UmbrellaPart)=>void;onLook:(part:UmbrellaPart)=>void}){
 const has=(p:UmbrellaPart)=>done.includes(p),complete=done.length===3;
 const state=(p:UmbrellaPart)=>`${has(p)?'is-filled':''} ${miss===p?'is-miss':''} ${(picked||look===p)&&!has(p)?'is-awaiting':''}`;
 // 보이는 그림(ub-part)과 놓는 영역(ub-zone)을 나눈다: 살은 덮개 안쪽에 그려지지만 놓는 영역은 겹치지 않게.
 const zone=(p:UmbrellaPart,hit:React.ReactNode)=><g key={p} className={`ub-zone ${state(p)}`} data-drop-slot={p} data-next-action={!picked&&look===p||undefined} role="button" tabIndex={has(p)?-1:0} aria-disabled={has(p)||undefined} aria-label={`${partNames[p]} 자리${has(p)?' · 연결 완료':picked?`에 ${picked} 놓기`:''}`}
  onClick={()=>{if(has(p))return;if(picked)onPlace(p);else onLook(p);}} onKeyDown={e=>{if((e.key==='Enter'||e.key===' ')&&!has(p)){e.preventDefault();if(picked)onPlace(p);else onLook(p);}}}>
  {hit}
  <g className="ub-tag" transform={`translate(${tags[p][0]} ${tags[p][1]})`}><rect x="-50" y="-15" width="100" height="30" rx="15"/><text textAnchor="middle" dy="6">{partNames[p]} {has(p)?'✓':miss===p?'?':'＋'}</text></g>
 </g>;
 return <figure data-next-action={!!picked&&!complete||undefined} className={`umbrella-blueprint ${complete?'is-complete':''}`} aria-label="점선 우산 그림: 재료 카드를 알맞은 부분에 끌어다 놓아요">
  <svg viewBox="0 0 400 360">
   <defs>
    <linearGradient id="ub-cloth" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#4f72c0"/><stop offset="1" stopColor="#233f80"/></linearGradient>
    <radialGradient id="ub-cloth-shine" cx=".35" cy=".25" r=".6"><stop stopColor="#fff" stopOpacity=".35"/><stop offset="1" stopColor="#fff" stopOpacity="0"/></radialGradient>
    <linearGradient id="ub-metal" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#8e9ea4"/><stop offset=".45" stopColor="#f2f6f7"/><stop offset="1" stopColor="#7d8d93"/></linearGradient>
    <linearGradient id="ub-wood" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#d4955a"/><stop offset="1" stopColor="#9a5a2a"/></linearGradient>
   </defs>
   <ellipse cx="200" cy="350" rx="120" ry="7" fill="#5d7d68" opacity=".14"/>
   <g className={`ub-part ${state('canopy')}`}>{has('canopy')?<><path d={canopy} fill="url(#ub-cloth)" stroke="#1d335f" strokeWidth="3" strokeLinejoin="round"/><path d={canopy} fill="url(#ub-cloth-shine)"/></>:<path className="ub-dash" d={canopy}/>}</g>
   <g className={`ub-part ${state('frame')}`}>{has('frame')?<><path d={ribs} fill="none" stroke={has('canopy')?'#c9d4d8':'url(#ub-metal)'} strokeWidth="3.5" strokeLinecap="round" opacity={has('canopy')?.85:1}/><path d="M200 26V300" stroke="#55666c" strokeWidth="9" strokeLinecap="round"/><path d="M200 26V300" stroke="url(#ub-metal)" strokeWidth="6" strokeLinecap="round"/><circle cx="200" cy="24" r="6" fill="url(#ub-metal)" stroke="#55666c" strokeWidth="2"/></>:<path className="ub-dash ub-dash-thin" d={`${ribs}M200 26V298`}/>}</g>
   <g className={`ub-part ${state('handle')}`}>{has('handle')?<><path d={handle} fill="none" stroke="#6e3d1c" strokeWidth="19" strokeLinecap="round"/><path d={handle} fill="none" stroke="url(#ub-wood)" strokeWidth="15" strokeLinecap="round"/><path d="M196 304V318Q196 340 222 341" fill="none" stroke="#f1c08a" strokeWidth="3" strokeLinecap="round" opacity=".7"/></>:<path className="ub-dash ub-dash-thick" d={handle}/>}</g>
   {zone('canopy',<path className="ub-hit" d={canopy}/>)}
   {zone('frame',<rect className="ub-hit" x="160" y={EDGE} width="80" height="122" rx="12"/>)}
   {zone('handle',<rect className="ub-hit" x="176" y="296" width="100" height="62" rx="12"/>)}
   {complete&&<g className="ub-rain" aria-hidden="true">{([[70,96,-46],[130,60,-34],[200,38,30],[270,60,34],[330,96,46]] as const).map(([x,hit,dx],i)=><path key={x} d={`M${x} 0c-5 7-7 11 0 11s5-4 0-11Z`} style={{animationDelay:`${i*.22}s`,'--hit':`${hit}px`,'--dx':`${dx}px`} as React.CSSProperties}/>)}</g>}
  </svg>
  {complete&&<span className="ub-done" role="status">우산 완성!</span>}
 </figure>;
}
