import {useEffect,useRef,useId,useState,type CSSProperties} from 'react';
import Phaser from 'phaser';
import {materials,sampleColors,shortNames,type Experiment} from '../domain/model';
import './experiment-stage.css';
export interface ExperimentProps {kind:'samples'|'solid'|'liquid'|'air'|'sand'|'bag';sample?:string;experiment?:Experiment;active?:boolean;moving?:boolean;solid?:number;volumes?:number[];airDown?:boolean;vent?:boolean;showAir?:boolean;inflated?:boolean;pumps?:number;onAction?:(i:number)=>void;reduced?:boolean;pour?:readonly number[];onHold?:(down:boolean)=>void;onTilt?:(tilt:number)=>void}
export default function ExperimentCanvas(props:ExperimentProps){
 if(props.kind==='samples')return <SampleExperiment {...props}/>;
 if(props.kind==='liquid')return <LiquidExperiment volumes={props.volumes??[1000,0,0]} reduced={props.reduced} pour={props.pour} moving={props.moving} onHold={props.onHold} onTilt={props.onTilt}/>;
 if(props.kind==='sand')return <SandExperiment/>;
 if(props.kind==='bag')return <BagExperiment inflated={!!props.inflated} pumps={props.pumps??(props.inflated?3:0)} reduced={props.reduced} onPump={props.onAction&&(()=>props.onAction!(0))}/>;
 return <CanvasExperiment {...props}/>;
}

function SampleExperiment({sample='rubber_soft',experiment='elastic_return',active=false,moving=false,reduced=false,onAction}:ExperimentProps){
 const m=materials.find(item=>item.id===sample)??materials[0],uid=useId().replace(/:/g,''),color=sampleColors[m.id];
 // 2026-12-01 tool pictures (references/generated/cards-20261202) in the places the drawn shapes had; the motion is unchanged.
 const tool=(name:string)=>`${import.meta.env.BASE_URL}assets/generated/cards/tool-${name}.webp`;
 const mechanical=experiment==='elastic_return'||experiment==='compression_recovery';
 const state=!active?'ready':moving?'running':'observed';
 const instructions={elastic_return:'집게를 당겼다가 놓아요.',compression_recovery:'같은 힘으로 눌렀다 떼요.',light_transmission:'뒤쪽 표시까지 빛이 가나 봐요.',water_absorption:'같은 크기의 물방울을 떨어뜨려요.'};
 const width=experiment==='elastic_return'&&moving&&m.cushioning?270:200;
 const height=experiment==='compression_recovery'&&moving&&m.cushioning?38:70;
 const sx=300-width/2,sy=153-height/2;
 const observations={
  elastic_return:m.cushioning?'당기는 동안 양 끝 사이가 멀어졌고, 놓은 뒤 점선 안에 들어왔어요.':'당기는 동안 양 끝 위치가 거의 같았어요.',
  compression_recovery:m.cushioning?'누르는 동안 높이가 낮아졌고, 놓은 뒤 점선 높이로 돌아왔어요.':'누르는 동안 높이가 거의 같았어요.',
  light_transmission:m.transparent?'손전등을 켜니 재료 뒤 별 표시가 밝게 보여요.':'손전등을 켜도 재료 뒤 별 표시가 어둡게 가려져 있어요.',
  water_absorption:m.waterResistant?'물방울이 재료 위에 둥글게 남아 있어요.':'물방울 자리에 넓고 짙은 자국이 생겼어요.',
 };
 return <figure className={`experiment-canvas experiment-stage sample-simulation ${state} ${reduced?'motion-reduced':''}`} data-experiment={experiment} style={{'--sample-color':color} as CSSProperties}>
  <figcaption className="experiment-stage-heading"><span className="experiment-eyebrow"><img className="experiment-specimen" src={`${import.meta.env.BASE_URL}assets/generated/materials/${m.id}.webp`} alt="" aria-hidden="true" onError={e=>{e.currentTarget.style.display='none';}}/>{shortNames[m.id]}</span><strong>{instructions[experiment]}</strong><span className={`experiment-state ${state}`}>{!active?'준비':moving?'시험 중':'관찰'}</span></figcaption>
  <div className="experiment-scene" role="img" aria-label={!active?`${shortNames[m.id]} 재료가 도구 아래에 놓여 있어요.`:moving?'같은 조건으로 재료를 시험하고 있어요.':observations[experiment]}>
   <svg viewBox="0 0 600 260" aria-hidden="true">
    <defs>
     <linearGradient id={`${uid}-sample`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff" stopOpacity=".62"/><stop offset=".4" stopColor={color}/><stop offset="1" stopColor={color}/></linearGradient>
     <linearGradient id={`${uid}-light`}><stop stopColor="#fff2a0" stopOpacity=".9"/><stop offset="1" stopColor="#ffd561" stopOpacity=".2"/></linearGradient>
     <linearGradient id={`${uid}-shadow`}><stop stopColor="#283f43" stopOpacity=".22"/><stop offset="1" stopColor="#283f43" stopOpacity="0"/></linearGradient>
     <clipPath id={`${uid}-clip`}><rect x={sx} y={sy} width={width} height={height} rx="10"/></clipPath>
    </defs>
    <ellipse cx="300" cy="218" rx="214" ry="13" fill="#7c927d" opacity=".12"/>
    <path d="M54 218H546" stroke="#a9bbac" strokeWidth="2"/>
    {mechanical&&<rect x="200" y="118" width="200" height="70" rx="10" fill="none" stroke="#718d81" strokeWidth="2" strokeDasharray="6 6"/>}
    {experiment==='light_transmission'&&<>
     <image href={tool('flashlight')} x="30" y="134" width="80" height="40"/>
     {active&&<><path d="M108 141 210 102V204L108 167Z" fill={`url(#${uid}-light)`}/>{m.transparent?<path d="M390 102 520 78V228L390 204Z" fill={`url(#${uid}-light)`}/>:<path d="M402 118 520 105V203L402 188Z" fill={`url(#${uid}-shadow)`}/>}</>}
     <image href={tool('card')} x="493" y="110" width="84" height="70"/>
     {active&&m.transparent&&<rect x="499" y="114" width="72" height="47" rx="3" fill="#fff3a8" opacity=".55"/>}
     <path transform="translate(535 137) scale(.8) translate(-535 -150)" d="m535 129 6 15 15 1-12 10 4 16-13-9-13 9 4-16-12-10 15-1Z" fill={active&&m.transparent?'#ce9c33':'#a5b3a6'} opacity={active&&!m.transparent?.28:1}/>
    </>}
    {experiment==='elastic_return'?<ElasticSample uid={uid} art={m.id==='wood_raw'?`${import.meta.env.BASE_URL}assets/generated/wood-sample.webp`:`${import.meta.env.BASE_URL}assets/generated/materials/${m.id}.webp`} stretchy={!!m.cushioning} transparent={!!m.transparent} idle={!active} moving={moving} reduced={reduced} onPull={onAction&&(()=>onAction(0))}/>:<g className="sim-sample">
     <rect x={sx} y={sy} width={width} height={height} rx="10" fill={`url(#${uid}-sample)`} opacity={m.transparent?.68:1} stroke="#647d77" strokeWidth="3"/>
     <image className="sample-material-art" href={m.id==='wood_raw'?`${import.meta.env.BASE_URL}assets/generated/wood-sample.webp`:`${import.meta.env.BASE_URL}assets/generated/materials/${m.id}.webp`} x={sx-width*.15} y={sy-height*.6} width={width*1.3} height={height*2.2} preserveAspectRatio={m.id==='wood_raw'?'none':'xMidYMid slice'} opacity={m.transparent?.75:1} clipPath={`url(#${uid}-clip)`}/>
     <g clipPath={`url(#${uid}-clip)`} opacity=".35" stroke="#fff" strokeWidth="3">
      {m.id==='wood_raw'?null:m.transparent?<><path d="m211 185 66-67M239 185l66-67" strokeWidth="9"/></>:<path d={`M${sx+10} ${sy+9}h${width-20}`} strokeWidth="4"/>}
     </g>
     {experiment==='water_absorption'&&active&&<>
      {m.waterResistant?<><path d="M300 120c-14 17-18 26 0 26s14-9 0-26Z" fill="#62badd" stroke="#318ab6" strokeWidth="2"/><path d="m294 135 3-5" stroke="white" strokeWidth="3"/></>:<><ellipse cx="300" cy="141" rx="42" ry="16" fill="#695d46" opacity=".54"/><ellipse cx="300" cy="141" rx="56" ry="21" fill="none" stroke="#6c7560" strokeWidth="2" strokeDasharray="4 5"/></>}
     </>}
    </g>}
    {experiment==='water_absorption'&&<><image href={tool('dropper')} x="289.6" y="24" width="20.8" height="62"/>{!active&&<image href={`${import.meta.env.BASE_URL}assets/generated/cards/raindrop.webp`} x="294" y="91" width="12" height="18"/>}</>}
    {experiment==='compression_recovery'&&<g className="sim-pressure-tool" transform={`translate(0 ${moving?sy-80:0})`}><image href={tool('press')} x="257" y="17" width="86" height="67"/>{moving&&<path d="M300 5v15m-8-8 8 8 8-8" fill="none" stroke="#3d7b66" strokeWidth="4"/>}</g>}
   </svg>
   {experiment==='light_transmission'&&<div className="experiment-position-labels" aria-hidden="true"><span>손전등</span><span>재료</span><span>뒤쪽 표시</span></div>}
   {mechanical&&<div className="experiment-outline-key"><i aria-hidden="true"/>점선: 시험 전 모양</div>}
  </div>

 </figure>;
}

/** 당기기 시험: 집게를 직접 끌어 당기면 고무가 가운데부터 가늘어지며 늘어나고, 놓으면 출렁이며 제자리로 돌아온다.
 * 단단한 재료는 거의 늘지 않고 집게만 버틴다. 단추(GestureButton)·자동 재생은 같은 움직임을 재생한다. */
function ElasticSample({uid,art,stretchy,transparent,idle,moving,reduced,onPull}:{uid:string;art:string;stretchy:boolean;transparent:boolean;idle:boolean;moving:boolean;reduced:boolean;onPull?:()=>void}){
 const [s,setS]=useState(0),[drag,setDrag]=useState(false);
 const cur=useRef(0),anim=useRef(0),fromDrag=useRef(false),grab=useRef<{x:number;side:number;scale:number}|null>(null);
 const set=(v:number)=>{cur.current=v;setS(v);};
 function spring(from:number){cancelAnimationFrame(anim.current);if(reduced){set(0);return;}const t0=performance.now();
  const step=(now:number)=>{const t=(now-t0)/1000;if(t>1.2){set(0);return;}set(from*Math.exp(-t/.17)*Math.cos(t*2*Math.PI*3.1));anim.current=requestAnimationFrame(step);};
  anim.current=requestAnimationFrame(step);}
 useEffect(()=>()=>cancelAnimationFrame(anim.current),[]);
 useEffect(()=>{
  if(fromDrag.current){fromDrag.current=false;return;}
  if(reduced){set(moving?1:0);return;}
  if(!moving)return;
  const t0=performance.now();
  const step=(now:number)=>{const t=(now-t0)/1000;if(t<.45){const k=t/.45;set(1-(1-k)*(1-k));}else if(t<.75)set(1);else{spring(1);return;}anim.current=requestAnimationFrame(step);};
  anim.current=requestAnimationFrame(step);
  return()=>cancelAnimationFrame(anim.current);
 },[moving,reduced]);
 const k=stretchy?s:s*.03,cy=153,L=200+150*k,x0=300-L/2,x1=300+L/2,mid=70*(1-.3*k);
 const edge=(o:number)=>{const y=cy+o,m=cy+o*mid/70;return {y,c:2*m-y};};
 const top=edge(-35),bot=edge(35);
 const body=`M${x0} ${top.y}Q300 ${top.c} ${x1} ${top.y}L${x1} ${bot.y}Q300 ${bot.c} ${x0} ${bot.y}Z`;
 const strained=!stretchy&&(drag?s>.25:moving);
 function down(side:number){return (e:React.PointerEvent<SVGRectElement>)=>{if(moving||e.button!==0)return;cancelAnimationFrame(anim.current);e.currentTarget.setPointerCapture(e.pointerId);grab.current={x:e.clientX,side,scale:e.currentTarget.ownerSVGElement?.getScreenCTM()?.a||1};setDrag(true);};}
 function move(e:React.PointerEvent){const g=grab.current;if(!g)return;const pull=Math.max(0,(e.clientX-g.x)/g.scale*g.side);set(Math.min(stretchy?1.1:1,pull/75));}
 // 손가락이 끊기면(pointercancel, 떼지 않고 잡음을 잃음) 놓은 것이 아니라서 시험하지 않고 집게만 돌아간다.
 function up(e:React.PointerEvent){const g=grab.current;if(!g)return;grab.current=null;setDrag(false);const v=cur.current;
  if(e.type==='pointerup'&&v>=(stretchy?.6:.4)&&onPull&&!moving){fromDrag.current=true;onPull();}
  spring(v);}
 const clamp=(x:number,side:number)=><g className="elastic-clamp" transform={`translate(${x} 0) scale(${side} 1)`}>
  <rect x="-14" y={cy-46} width="34" height="92" rx="6" fill={`url(#${uid}-metal)`} stroke="#4f6660" strokeWidth="2.5"/>
  <path d={`M-14 ${cy-36}h34M-14 ${cy+36}h34`} stroke="#3f5751" strokeWidth="2"/>
  <circle cx="3" cy={cy-27} r="4" fill="#dfe8e4" stroke="#4f6660" strokeWidth="1.5"/><circle cx="3" cy={cy+27} r="4" fill="#dfe8e4" stroke="#4f6660" strokeWidth="1.5"/>
  <rect x="20" y={cy-10} width="46" height="20" rx="10" fill="#4d8271" stroke="#335f52" strokeWidth="2"/>
  <path d={`M30 ${cy-4}v8M38 ${cy-4}v8M46 ${cy-4}v8`} stroke="#9cc8b5" strokeWidth="2" strokeLinecap="round"/>
  {idle&&!drag&&s===0&&<path className="elastic-hint" d={`m76 ${cy-10} 10 10-10 10m12-20 10 10-10 10`} fill="none" stroke="#2f6f5c" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>}
  <rect className="elastic-grip" x="-22" y={cy-62} width="100" height="124" fill="transparent" onPointerDown={down(side)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}/>
 </g>;
 return <g className={`sim-elastic ${drag?'is-dragging':''} ${strained?'is-straining':''}`}>
  <defs>
   <clipPath id={`${uid}-elastic`}><path d={body}/></clipPath>
   <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="1" y2="0"><stop stopColor="#c8d4cf"/><stop offset=".45" stopColor="#f3f7f4"/><stop offset="1" stopColor="#97aaa3"/></linearGradient>
  </defs>
  <g className="elastic-body">
   <path d={body} fill={`url(#${uid}-sample)`} opacity={transparent?.68:1}/>
   <image className="sample-material-art" href={art} x={x0-L*.15} y={cy-35-42} width={L*1.3} height={154} preserveAspectRatio="none" opacity={transparent?.75:1} clipPath={`url(#${uid}-elastic)`}/>
   {k>0&&<g clipPath={`url(#${uid}-elastic)`}>
    <path d={body} fill="#fff" opacity={Math.min(.3,.3*k)}/>
    {[-17,0,17].map(o=>{const e=edge(o);return <path key={o} d={`M${x0+18} ${e.y}Q300 ${e.c} ${x1-18} ${e.y}`} fill="none" stroke="#fff" strokeWidth="1.6" opacity={Math.min(.55,.55*k)}/>;})}
   </g>}
   <path d={body} fill="none" stroke="#647d77" strokeWidth="3" strokeLinejoin="round"/>
  </g>
  {clamp(x0,-1)}{clamp(x1,1)}
 </g>;
}

// 기울인 컵 안의 물: 컵 안쪽 좌표(왼쪽 위 0,0)에서 아래쪽(중력) 방향으로 level보다 깊은 부분의 다각형
function tiltedWater(w:number,h:number,angle:number,level:number){
 const gx=Math.sin(angle),gy=Math.cos(angle),box=[[0,0],[w,0],[w,h],[0,h]],out:number[][]=[];
 box.forEach((p,i)=>{const q=box[(i+1)%4],a=p[0]*gx+p[1]*gy-level,b=q[0]*gx+q[1]*gy-level;if(a>=0)out.push(p);if(a>=0!==b>=0){const t=a/(a-b);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}});
 return out;
}
const polygonArea=(poly:number[][])=>Math.abs(poly.reduce((sum,p,i)=>{const q=poly[(i+1)%poly.length];return sum+p[0]*q[1]-q[0]*p[1];},0))/2;
// f가 줄어드는 함수일 때 f(x)=0인 x
const solveDown=(f:(x:number)=>number,lo:number,hi:number)=>{for(let i=0;i<24;i++){const mid=(lo+hi)/2;if(f(mid)>0)lo=mid;else hi=mid;}return (lo+hi)/2;};

function LiquidExperiment({volumes,reduced,pour,moving,onHold,onTilt}:{volumes:number[];reduced?:boolean;pour?:readonly number[];moving?:boolean;onHold?:(down:boolean)=>void;onTilt?:(tilt:number)=>void}){
 const uid=useId().replace(/:/g,''),widths=[77,110,66],heights=[133,94,157],capacities=[1400,1600,1200];
 // 붓는 컵은 받는 용기 위로 들려 기울고(lift 0→1), 손을 떼거나 다 부으면 제자리로 돌아온다.
 // 컵을 끌면(drag) lift가 손가락을 따라간다: 0.6이면 물 표면이 입구에 닿고, 더 기울일수록 굵게 나온다. 손을 떼면 제자리로 돌아온다.
 const root=useRef<HTMLDivElement>(null),active=useRef<readonly number[]|undefined>(undefined),lift=useRef(0),gap=useRef(0),[,redraw]=useState(0);
 const drag=useRef<{x:number;y:number;scale:number;moved:boolean}|null>(null),[dragging,setDragging]=useState(false);
 if(moving&&pour&&active.current!==pour){active.current=pour;lift.current=0;}
 const measure=()=>{const pair=active.current,cells=root.current?.children;if(!pair||!cells)return;const svg=cells[pair[0]].querySelector('svg');gap.current=(cells[pair[1]].getBoundingClientRect().left-cells[pair[0]].getBoundingClientRect().left)/(svg?.getScreenCTM()?.a||1);};
 // 다 부어 다음 차례로 넘어가면 끌던 손은 놓은 것으로 본다.
 useEffect(()=>{if(drag.current){drag.current=null;setDragging(false);}},[pour]);
 useEffect(()=>{
  const pair=active.current,cells=root.current?.children;if(!pair||!cells||dragging)return;
  if(moving)measure();
  const goal=moving?1:0;if(reduced){lift.current=goal;redraw(n=>n+1);return;}
  let frame=0,last=performance.now();
  const tick=(now:number)=>{const d=(now-last)/320;last=now;lift.current=Math.max(0,Math.min(1,lift.current+(moving?d:-d)));redraw(n=>n+1);if(lift.current!==goal)frame=requestAnimationFrame(tick);};
  frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
 },[moving,reduced,dragging]);
 const l=dragging?Math.min(1,lift.current/.6):lift.current,e=l*l*(3-2*l),flow=dragging&&lift.current>=.6?.35+.65*Math.min(1,(lift.current-.6)/.4):0,from=e>0?active.current?.[0]:undefined,to=active.current?.[1]??0;
 return <figure className={`experiment-canvas experiment-stage liquid-simulation ${reduced?'motion-reduced':''}`}>
  <figcaption className="experiment-stage-heading"><span className="experiment-eyebrow">물 옮기기</span><strong>물높이를 봐요.</strong></figcaption>
  <div ref={root} className="liquid-vessels" role="img" aria-label={`처음 물의 양을 100으로 볼 때, 처음 컵 ${volumes[0]/10}, 넓은 용기 ${volumes[1]/10}, 길쭉한 용기 ${volumes[2]/10}만큼 담겨 있어요. 옮기는 동안 물을 흘리지 않았어요.`}>
   {['처음 컵','넓은 용기','길쭉한 용기'].map((name,i)=>{
    const w=widths[i],h=heights[i],left=80-w/2,top=180-h,fill=Math.max(0,Math.min(volumes[i]??0,capacities[i]))/capacities[i],waterH=fill*h,baseline=180-1000/capacities[0]*heights[0];
    const lifted=i===from,grab=!!onHold&&pour?.[0]===i,glass=<path d={`M0 0v${h-4}q0 4 4 4h${w-8}q4 0 4-4V0`} fill={`url(#${uid}-glass-${i})`} stroke="#668f8b" strokeWidth="3"/>,art=<image href={`${import.meta.env.BASE_URL}assets/generated/lab-glass.webp`} x="-4" y="-6" width={w+8} height={h+15} preserveAspectRatio="none"/>;
    let cup=<g transform={`translate(${left} ${top})`}>{glass}<rect className="liquid-fill" x="3" y={h-waterH} width={w-6} height={waterH} rx="2" fill={`url(#${uid}-water-${i})`} opacity=".88"/>{waterH>0&&<ellipse className="liquid-surface" cx={w/2} cy={h-waterH} rx={w/2-3} ry="3" fill="#a6e7ee" stroke="#3b9fb8" strokeWidth="1.5"/>}{art}</g>,stream=null;
    if(lifted){
     const dir=to>i?1:-1,inner=w-6,area=fill*inner*h,lipX=dir>0?inner:0;
     // 물 표면이 컵 입구 끝에 닿는 기울기까지 기울인다: 남은 물이 적을수록 더 눕는다.
     const full=solveDown(a=>polygonArea(tiltedWater(inner,h,dir*a,Math.sin(dir*a)*lipX))-area,0,Math.PI/2),angle=dir*e*full;
     const water=tiltedWater(inner,h,angle,solveDown(c=>polygonArea(tiltedWater(inner,h,angle,c))-area,Math.min(0,Math.sin(angle)*inner),Math.max(0,Math.sin(angle)*inner)+Math.cos(angle)*h));
     const homeX=left+(dir>0?w:0),spoutX=80+gap.current-dir*(widths[to]/2-8),spoutY=180-heights[to]-16,x=homeX+(spoutX-homeX)*e,y=top+(spoutY-top)*e-Math.sin(Math.PI*e)*24;
     const targetWater=Math.max(0,Math.min(volumes[to]??0,capacities[to]))/capacities[to]*heights[to];
     cup=<g transform={`translate(${x} ${y}) rotate(${angle*180/Math.PI}) translate(${dir>0?-w:0} 0)`}>{glass}{water.length>2&&<polygon className="liquid-fill" points={water.map(p=>`${p[0]+3},${p[1]}`).join(' ')} fill={`url(#${uid}-water-${i})`} stroke="#a6e7ee" strokeWidth="1.5" strokeLinejoin="round" opacity=".88"/>}{art}</g>;
     if((moving&&lift.current===1||flow>0)&&fill>0)stream=<path className="liquid-stream" d={`M${spoutX} ${spoutY}V${178-targetWater}`} stroke="#5cc0d8" strokeWidth={flow?2+4*flow:5} strokeLinecap="round" opacity=".85"/>;
    }
    return <div className={`liquid-vessel ${volumes[i]>0?'has-water':''} ${lifted?'is-pouring':''}`} key={name}>
     <svg viewBox="0 -84 160 288" aria-hidden="true"><defs><linearGradient id={`${uid}-glass-${i}`}><stop stopColor="#def1ed" stopOpacity=".8"/><stop offset=".5" stopColor="#fbfffc" stopOpacity=".3"/><stop offset="1" stopColor="#c2dedc" stopOpacity=".7"/></linearGradient><linearGradient id={`${uid}-water-${i}`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#82d9e9"/><stop offset="1" stopColor="#3ba7c7"/></linearGradient></defs>
      <ellipse cx="80" cy="188" rx={w/2+12} ry="7" fill="#597c70" opacity=".12"/>
      {stream}<g className={grab&&!moving&&!lifted?'liquid-ready':undefined}>{cup}</g>
      {i===0&&<path d={`M${left-8} ${baseline}h${w+16}`} stroke="#bc8445" strokeWidth="2.5" strokeDasharray="5 4"/>}
      {/* 붓는 컵을 받는 용기 쪽(또는 위)으로 끌면 기울인 만큼 붓고, 끌지 않고 눌렀다 떼면 옆의 「물 붓기」처럼 붓는다 */}
      <rect className="liquid-grab" x={left-8} y={top-8} width={w+16} height={h+16} fill="transparent" pointerEvents={grab?'all':'none'}
       onPointerDown={ev=>{if(ev.button!==0||!pour)return;if(!onTilt){onHold?.(true);return;}ev.currentTarget.setPointerCapture(ev.pointerId);drag.current={x:ev.clientX,y:ev.clientY,scale:ev.currentTarget.ownerSVGElement?.getScreenCTM()?.a||1,moved:false};active.current=pour;measure();setDragging(true);}}
       onPointerMove={ev=>{const d=drag.current;if(!d||!pour)return;const dir=pour[1]>pour[0]?1:-1,reach=Math.max(dir*(ev.clientX-d.x),d.y-ev.clientY)/d.scale;if(Math.abs(reach)>6)d.moved=true;const t=Math.max(0,Math.min(1,reach/110));lift.current=t;redraw(n=>n+1);onTilt?.(t);}}
       onPointerUp={()=>{const d=drag.current;if(!d)return;drag.current=null;setDragging(false);onTilt?.(0);if(!d.moved)onHold?.(true);}}
       onPointerCancel={()=>{if(!drag.current)return;drag.current=null;setDragging(false);onTilt?.(0);}}/>
     </svg>
     <span className="liquid-vessel-name">{name}</span>
    </div>;
   })}
  </div>
  <p className="experiment-outline-key liquid-reference"><i aria-hidden="true"/>점선: 처음 물높이</p>
 </figure>;
}

function SandExperiment(){
 const uid=useId().replace(/:/g,''),sandAsset=`${import.meta.env.BASE_URL}assets/generated/sand-observation.webp`;
 return <figure className="experiment-canvas experiment-stage sand-simulation"><figcaption className="experiment-stage-heading"><span className="experiment-eyebrow">알갱이 확대 관찰</span></figcaption><div className="sand-comparison" role="img" aria-label="모래 더미는 작은 고체 알갱이로 이루어져 있어요. 더미의 모습은 달라져도 알갱이 각각은 모양을 유지해요."><div className="sand-view"><img className="sand-observation-art" src={sandAsset} alt="" draggable={false}/><span>모래 더미</span></div><span className="sand-zoom-arrow" aria-hidden="true">→</span><div className="sand-view sand-magnified"><svg viewBox="0 0 240 190" aria-hidden="true"><defs><clipPath id={`${uid}-sand-lens`}><circle cx="113" cy="86" r="66"/></clipPath></defs><circle cx="113" cy="86" r="70" fill="#f6f5ee" stroke="#658c7b" strokeWidth="7"/><g clipPath={`url(#${uid}-sand-lens)`}><image href={sandAsset} x="-410" y="-310" width="1080" height="540" preserveAspectRatio="xMidYMid meet"/></g><path d="m164 137 45 43" stroke="#658c7b" strokeWidth="16" strokeLinecap="round"/></svg><span>알갱이 하나</span></div></div></figure>;
}

/** 공기주머니: 그림 속 펌프 손잡이를 끝까지 눌러 내리면 공기 방울이 관을 지나 주머니가 한 단계씩 부푼다.
 * 손잡이는 끌어 내려도 되고 톡 눌러도 된다(톡 누르면 한 번 끝까지 눌렸다 올라온다). 옆 패널 단추·자동 재생도 같은 손잡이 움직임을 보여 준다. */
function BagExperiment({inflated,pumps,reduced,onPump}:{inflated:boolean;pumps:number;reduced?:boolean;onPump?:()=>void}){
 const assetBase=`${import.meta.env.BASE_URL}assets/generated/`,uid=useId().replace(/:/g,'');
 const [travel,setTravel]=useState(0),[drag,setDrag]=useState(false);
 const grab=useRef<{y:number;scale:number;counted:boolean}|null>(null),mine=useRef(false),last=useRef(pumps),timer=useRef(0);
 const canPump=!!onPump&&pumps<3;
 function stroke(){clearTimeout(timer.current);setTravel(1);timer.current=window.setTimeout(()=>setTravel(0),reduced?120:200);}
 function count(){if(!canPump)return;mine.current=true;onPump!();}
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 // SMIL begin="0s"는 문서 시작 기준이라, 새로 그린 공기 방울은 직접 출발시킨다.
 const puff=useRef<SVGGElement>(null);
 useEffect(()=>{puff.current?.querySelectorAll('circle').forEach(c=>c.querySelectorAll<SVGAnimationElement>('animate,animateMotion').forEach(a=>a.beginElementAt(Number(c.dataset.delay))));},[pumps]);
 // 패널 단추·자동 재생으로 늘어난 횟수도 손잡이가 한 번 눌렸다 올라오게 한다.
 useEffect(()=>{if(pumps>last.current&&!mine.current)stroke();mine.current=false;last.current=pumps;},[pumps]);
 function down(e:React.PointerEvent<SVGRectElement>){if(!canPump||e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);grab.current={y:e.clientY,scale:e.currentTarget.ownerSVGElement?.getScreenCTM()?.d||1,counted:false};setDrag(true);setTravel(.12);}
 function move(e:React.PointerEvent){const g=grab.current;if(!g)return;const t=Math.max(.12,Math.min(1,(e.clientY-g.y)/g.scale/30));setTravel(t);if(t>=.9&&!g.counted){g.counted=true;count();}}
 function up(){const g=grab.current;if(!g)return;grab.current=null;setDrag(false);if(!g.counted){count();stroke();}else setTravel(0);}
 const size=[0,.5,.75,1][Math.min(3,pumps)];
 return <figure className={`experiment-canvas experiment-stage bag-simulation ${reduced?'motion-reduced':''}`}>
  <figcaption className="experiment-stage-heading"><span className="experiment-eyebrow">공기주머니 관찰</span><strong>{inflated?'넣기 전과 견주어 봐요.':'펌프 손잡이를 꾹 눌러 주머니에 공기를 넣어 봐요.'}</strong></figcaption>
  <div className="experiment-scene" role="img" aria-label={inflated?'호스로 연결된 주머니의 위아래가 벌어져 둥글게 부풀었어요.':pumps>0?'펌프를 누를 때마다 공기가 관을 지나 주머니가 조금씩 부풀어요.':'펌프와 연결된 주머니의 위아래가 붙어 납작해요.'}>
   <svg viewBox="0 0 600 260" aria-hidden="true">
    <defs>
     <clipPath id={`${uid}-rod`}><rect x="40" y="0" width="130" height="82"/></clipPath>
     <clipPath id={`${uid}-barrel`}><rect x="40" y="80" width="130" height="180"/></clipPath>
    </defs>
    <ellipse cx="335" cy="232" rx="210" ry="10" fill="#758a72" opacity=".1"/>
    <path d="M132 198H170Q187 198 187 164V150Q187 135 207 135H236" fill="none" stroke="#648b7c" strokeWidth="10" strokeLinecap="round"/>
    <path d="M132 196H170Q185 196 185 164V150Q185 133 207 133H236" fill="none" stroke="#b5d9cc" strokeWidth="3" strokeLinecap="round"/>
    <g clipPath={`url(#${uid}-rod)`}><image className={`pump-handle ${drag?'is-dragging':''}`} href={`${assetBase}air-pump.webp`} x="60" y="22" width="88" height="210" preserveAspectRatio="none" style={{transform:`translateY(${travel*30}px)`}}/></g>
    <image href={`${assetBase}air-pump.webp`} x="60" y="22" width="88" height="210" preserveAspectRatio="none" clipPath={`url(#${uid}-barrel)`}/>
    {pumps>0&&!reduced&&<g key={`puff-${pumps}`} ref={puff} className="pump-puff">{[0,.12,.24].map(d=><circle key={d} data-delay={d} r={d?4:5.5} fill="#effcff" stroke="#5aa9c4" strokeWidth="1.5" opacity="0"><animateMotion dur=".55s" begin="indefinite" fill="freeze" path="M132 197H170Q186 197 186 164V150Q186 134 207 134H236"/><animate attributeName="opacity" dur=".55s" begin="indefinite" values="0;1;1;0" fill="freeze"/></circle>)}</g>}
    {pumps===0?<image className="air-pouch-art" href={`${assetBase}air-pouch-flat.webp`} x="225" y="111" width="320" height="48" preserveAspectRatio="none"/>
     :<image key={pumps} className="air-pouch-art air-pouch-grow" href={`${assetBase}air-pouch-inflated.webp`} x="225" y="58" width="320" height="150" preserveAspectRatio="none" style={{'--pouch':size} as CSSProperties}/>}
    {inflated&&<path d="M179 156v-15q0-14 16-14h15m-7-7 8 7-8 7" fill="none" stroke="#397e6d" strokeWidth="3" strokeLinecap="round"/>}
    {canPump&&!drag&&travel===0&&<path className="pump-hint" d="M104 -2v12m-8-7 8 8 8-8" fill="none" stroke="#2f6f5c" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>}
    {canPump&&<rect className="pump-grip" x="52" y="4" width="104" height="236" fill="transparent" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={()=>{grab.current=null;setDrag(false);setTravel(0);}}/>}
   </svg>
   <div className="experiment-position-labels" aria-hidden="true"><span>손펌프</span><span>연결관</span><span>공기주머니</span></div>
  </div>
 </figure>;
}

function CanvasExperiment(props:ExperimentProps){const host=useRef<HTMLDivElement>(null),live=useRef(props);live.current=props;
 useEffect(()=>{if(!host.current)return;
 class ExperimentScene extends Phaser.Scene {
  g!:Phaser.GameObjects.Graphics;labels:Phaser.GameObjects.Text[]=[];signature='';lastDown=!!live.current.airDown;lastVent=false;lastInflated=false;downTime=-10000;ventTime=-10000;bagTime=-10000;
  create(){this.g=this.add.graphics();document.fonts.load('24px NanumSquareNeo').then(()=>{this.signature='';}).catch(()=>{});if(live.current.kind==='solid'){for(let i=0;i<3;i++)this.add.zone(110+i*200,220,155,225).setInteractive({useHandCursor:true}).on('pointerdown',()=>live.current.onAction?.(i));}else if(live.current.kind==='air')this.add.zone(315,190,220,260).setInteractive({useHandCursor:true}).on('pointerdown',()=>live.current.onAction?.(0));}
  label(x:number,y:number,text:string,color='#39556a',size=24){this.labels.push(this.add.text(x,y,text,{fontFamily:'NanumSquareNeo, Malgun Gothic, sans-serif',fontSize:`${Math.max(size,22)}px`,wordWrap:{width:Math.max(100,Math.min(580,2*Math.min(x,630-x)-10)),useAdvancedWrap:true},color,align:'center'}).setOrigin(.5,0));}
  update(time:number){const p=live.current,g=this.g;if(!g)return;
   if(!!p.airDown!==this.lastDown){this.lastDown=!!p.airDown;this.downTime=time;}if(!!p.vent!==this.lastVent){this.lastVent=!!p.vent;this.ventTime=time;}if(!!p.inflated!==this.lastInflated){this.lastInflated=!!p.inflated;this.bagTime=time;}
   const downProgress=p.reduced?1:Math.min(1,(time-this.downTime)/900),ventProgress=p.reduced?1:Math.min(1,(time-this.ventTime)/900),bagProgress=p.reduced?1:Math.min(1,(time-this.bagTime)/650);
   const animating=!!p.moving||downProgress<1||ventProgress<1||bagProgress<1;const signature=JSON.stringify(p)+(animating?Math.floor(time/33):'');if(signature===this.signature)return;this.signature=signature;
   g.clear();this.labels.forEach(l=>l.destroy());this.labels=[];
   g.fillStyle(0xe1e9df,.7).fillEllipse(315,345,560,30);
   if(p.kind==='solid'){
    const widths=[115,165,100],heights=[185,130,220];
    for(let i=0;i<3;i++){
     const x=110+i*200,w=widths[i],h=heights[i],top=325-h;
     g.fillStyle(0xe7f3ef,.8).fillRect(x-w/2,top,w,h);
     g.lineStyle(4,0x71949e);g.beginPath();g.moveTo(x-w/2,top);g.lineTo(x-w/2,325);g.lineTo(x+w/2,325);g.lineTo(x+w/2,top);g.strokePath();this.label(x,355,['처음 컵','넓은 용기','길쭉한 용기'][i]);
     if(p.solid===i){g.lineStyle(2,0x8a9994,.7).strokeRect(x-28,254,56,62);g.fillStyle(0xce9258).fillRect(x-27,260,54,60);g.fillStyle(0xe3b77c).fillTriangle(x-27,260,x-12,244,x+42,244).fillTriangle(x-27,260,x+42,244,x+27,260);g.fillStyle(0x986e45).fillTriangle(x+27,260,x+42,244,x+42,304).fillTriangle(x+27,260,x+42,304,x+27,320);}
    }
    this.label(315,20,'같은 나무토막 · 모양과 크기를 비교해 봐');
   }else if(p.kind==='air'){
    g.fillStyle(0xdbeaf0).fillRoundedRect(95,55,440,285,15);g.fillStyle(0x78bfda,.78).fillRect(100,135,430,200);g.lineStyle(4,0x6d9baa).strokeRoundedRect(95,55,440,285,15);
    const top=p.airDown?15+150*downProgress:15,bottom=top+135;g.fillStyle(p.showAir?0xffe2a0:0xf4f8ec,.9).fillRect(250,top,130,135);
    if(p.airDown){const water=p.vent?17+103*ventProgress:17*downProgress;g.fillStyle(0x79c3df,.9).fillRect(253,bottom-water,124,water);}
    g.lineStyle(5,0x6c8795);g.beginPath();g.moveTo(250,bottom);g.lineTo(250,top);g.lineTo(380,top);g.lineTo(380,bottom);g.strokePath();g.fillStyle(p.vent&&ventProgress>.8?0x8ac4d2:0xfffef4).fillRect(286,top+13,58,25);g.lineStyle(2,0x9ca49b).strokeRect(286,top+13,58,25);
    if(p.vent&&ventProgress<1){g.lineStyle(2,0xeafcff);for(let i=0;i<5;i++){const y=155-((time/20+i*19)%75);g.strokeCircle(315+Math.sin(i)*9,y,5+i%3);}}else if(!p.vent){g.fillStyle(0xbb8762).fillRect(303,top-5,24,8);}
    this.label(315,355,p.vent?'컵 기울임 · 물이 더 들어왔어':p.airDown?'컵 곧게 · 공기 공간이 남아 있어':'컵 입구가 아래를 향하게 넣어 봐');
    if(p.showAir)this.label(470,75,'노란색은\n공기 위치 표시', '#826b40',16);
   }else{const bw=p.inflated?180+110*bagProgress:180,bh=p.inflated?35+145*bagProgress:35;g.fillStyle(0xe8b277,.8).fillEllipse(315,240,bw,bh);g.lineStyle(4,0xa17c5d).strokeEllipse(315,240,bw,bh);g.lineStyle(8,0x778d8c).lineBetween(180,240,80,290);g.fillStyle(0x779395).fillRect(40,270,50,55);this.label(315,75,p.inflated?'공기가 들어가 주머니가 부풀었어':'펌프로 주머니에 공기를 넣어 봐');}
  }
 }
 const game=new Phaser.Game({type:Phaser.CANVAS,canvas:document.createElement('canvas'),parent:host.current,width:630,height:410,transparent:true,scene:ExperimentScene,scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},banner:false,audio:{noAudio:true}});return()=>game.destroy(true);
 },[props.kind]);
 return <div ref={host} className="experiment-canvas" role="img" aria-label={`${{samples:'재료 반응',solid:'세 용기와 같은 크기의 고체',liquid:'세 용기 사이 액체 이동',air:'뒤집힌 컵과 공기 공간',sand:'모래 더미와 알갱이 확대',bag:'공기 주머니'}[props.kind]} 실험. 아래 버튼으로 조작할 수 있어.`}/>;
}

