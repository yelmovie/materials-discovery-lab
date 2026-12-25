import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {DragBoard} from './DragBoard';
import {playSound} from '../services/audio';
import './hands-on-lab.css';

// 2026-12-25 새 의뢰 세 개를 손으로 푼다(S05-a 쇠구슬 방식). 학생이 해 본 행동이 곧 지금 있는 보기 번호(onTry)가 되어
// 같은 채점·도움말·「다시 도전」 별을 그대로 쓴다. 글을 읽고 고르는 보기는 띄우지 않는다. 그림은 이미 있는 것만 쓴다.
export const handsOnIds=['S01-d','S06-a','S09-e'] as const;
// 카드 한 장만 빛나면 답을 알려 주게 된다: 처음엔 카드 줄 전체가 빛나고(needs-card), 맞는 카드·그릇은 첫 자리에 두지 않는다(밀대·물높이는 둘 중 둘째, 물대포는 셋 중 가운데). 한 자리만 누르면 셋을 다 풀 수 없다.
// closed: 틀린 뒤 「1 탐구」를 다시 보기 전까지 실험대가 닫힌다(ChallengePanel).
type Props={id:string;reduced:boolean;struck:string[];solved:boolean;closed?:boolean;onTry:(option:string)=>void};
const CARD='/assets/generated/cards/',CANNON='/assets/generated/cannon/',GLASS='/assets/generated/lab-glass.webp';

function useRun(reduced:boolean){
 const [run,setRun]=useState<{id:string;phase:'busy'|'seen'}|null>(null),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 // 결과가 그림으로 다 보인 뒤에 채점한다.
 const start=(id:string,then:()=>void)=>{clearTimeout(timer.current);setRun({id,phase:'busy'});timer.current=setTimeout(()=>{setRun({id,phase:'seen'});then();},reduced?300:1500);};
 return [run,start,()=>setRun(null)] as const;
}

/** S01-d: 얇은 날과 긴 막대를 젖은 유리에 대고 민다. 날은 휘어 붙어 물기를 걷고, 막대는 창틀·창살에 걸려 틈이 남아 물방울이 군데군데 남는다. */
// 물방울 자리(창문 그림 안 %): 유리 네 칸 안에만 둔다. 홀수 번째는 막대가 못 걷는 자리.
const DROPS=[[32,34],[40,24],[64,30],[72,42],[30,62],[40,74],[62,66],[70,58]];
const SWEEP={from:12,to:88,ms:1200}; // 밀대가 지나가는 높이(창문 그림 %)와 시간. 물방울은 날이 닿는 때에 맞춰 없어진다.
// 옆에서 본 모습: 유리는 창틀·창살보다 낮다. 휘는 날은 유리까지 내려가 붙고, 곧은 막대는 창틀·창살에 걸려 틈이 남는다.
function SideView({tool}:{tool:'blade'|'bar'}){
 return <span className="lab-side" aria-label={tool==='blade'?'옆에서 보면 날이 유리에 붙어 있어요':'옆에서 보면 막대와 유리 사이에 틈이 있어요'}>
  <b>옆에서 본 모습</b>
  <svg viewBox="0 0 160 76" aria-hidden="true">
   <rect x="6" y="52" width="148" height="12" rx="2" fill="#bfe6f5" stroke="#5a4326" strokeWidth="2.5"/><path d="M12 56 H148" stroke="#fff" strokeWidth="2" opacity=".8"/>
   {[[6,16],[74,12],[140,16]].map(([x,w])=><rect key={x} x={x} y="36" width={w} height="28" rx="3" fill="#c8823f" stroke="#5a4326" strokeWidth="2.5"/>)}
   {tool==='bar'?<><rect x="4" y="24" width="152" height="12" rx="3" fill="#c9d3da" stroke="#5a4326" strokeWidth="2.5"/><path d="M8 28 H152" stroke="#fff" strokeWidth="2" opacity=".7"/>
     {[40,112].map(x=><image key={x} href={`${CARD}raindrop.webp`} x={x} y="38" width="10" height="14"/>)}</>
    :[10,7].map((w,i)=><path key={w} d="M6 33 H22 C30 33 30 51 38 51 H70 C76 51 76 33 80 33 C84 33 84 51 90 51 H122 C130 51 130 33 138 33 H154" fill="none" stroke={i?'#d24a43':'#5a4326'} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round"/>)}
  </svg>
 </span>;
}
function SqueegeeLab({reduced,struck,solved,closed,onTry}:Props){
 const [run,start]=useRun(reduced),busy=run?.phase==='busy';
 const parts=[{id:'bar',label:'긴 막대',image:`${CARD}maker-metal-v.webp`},{id:'blade',label:'얇은 날',image:`${CARD}maker-rubber-v.webp`}];
 const place=(id:string)=>{if(busy||solved||struck.includes(id))return;start(id,()=>onTry(id));};
 const used=run?.id as 'blade'|'bar'|undefined;
 const gone=(i:number)=>used==='blade'||(used==='bar'&&i%2===0);
 return <div inert={closed||undefined} className={`challenge-hero hands-on-lab squeegee-lab${!run?' needs-card':''}`}>
  <p className="lab-instruction">{!run?'날이나 막대를 젖은 유리창에 대고 밀어 봐요.':used==='blade'?'날이 휘어 유리에 꼭 붙었어요.':'막대와 유리 사이에 틈이 남았어요.'}</p>
  <DragBoard variant="cards" label="부품을 유리창으로 끌어 놓아요. 부품을 누른 뒤 유리창을 눌러도 돼요."
   tokens={parts.filter(p=>!struck.includes(p.id)).map(p=>({...p,placed:used===p.id,check:false}))} slots={[{id:'glass',label:'젖은 유리창'}]}
   onPlace={id=>place(id)} renderTargets={({picked,place:put})=><button type="button" className={`lab-scene squeegee-glass ${picked?'is-awaiting':''}`} data-drop-slot="glass" aria-label={picked?'유리창에 대고 밀기':'젖은 유리창'} onClick={()=>picked&&put('glass')}>
    <span className="lab-pane" style={{'--sweep-from':`${SWEEP.from}%`,'--sweep-to':`${SWEEP.to}%`,'--sweep-ms':`${reduced?0:SWEEP.ms}ms`} as CSSProperties}>
     <img className="lab-window" src={`${CANNON}window-clean.webp`} alt="" draggable={false}/>
     {DROPS.map(([x,y],i)=><img key={i} className={`lab-drop ${gone(i)?'is-wiped':''}`} style={{left:`${x}%`,top:`${y}%`,transitionDelay:gone(i)&&!reduced?`${Math.round((y-SWEEP.from)/(SWEEP.to-SWEEP.from)*SWEEP.ms)}ms`:undefined}} src={`${CARD}raindrop.webp`} alt="" draggable={false}/>)}
     {used&&<img className={`lab-wiper is-${used} ${busy?'is-sweeping':'is-done'}`} src={parts.find(p=>p.id===used)!.image} alt="" draggable={false}/>}
    </span>
    {used&&run?.phase==='seen'&&<SideView tool={used}/>}
   </button>}/>
 </div>;
}

/** S06-a: 길쭉한 용기의 물을 처음 컵(점선)이나 넓은 용기에 다시 붓는다. 처음 컵에선 점선에 꼭 맞고, 넓은 용기에선 낮아진다. */
function WaterHeightLab({reduced,struck,solved,closed,onTry}:Props){
 const [run,start,reset]=useRun(reduced),busy=run?.phase==='busy';
 const place=(slot:string)=>{const option=slot==='cup'?'return':'wide';if(busy||solved||struck.includes(option))return;playSound('pour');start(slot,()=>onTry(option));};
 // 물이 옮겨 간 곳: 처음 컵 = 점선 높이(60%), 넓은 용기 = 낮게(28%), 길쭉한 용기는 비어 간다.
 const into=run?.id,level=(vessel:string)=>vessel==='tall'?(into?0:82):vessel===into?(vessel==='cup'?60:28):0;
 const vessel=(id:string,name:string)=><div className={`lab-vessel vessel-${id} ${into===id?'is-filling':''}`}><div className="lab-water" style={{height:`${level(id)}%`}}/>{id==='cup'&&<i className="lab-line" aria-hidden="true"/>}<img src={GLASS} alt="" draggable={false}/><span>{name}</span></div>;
 return <div inert={closed||undefined} className={`challenge-hero hands-on-lab height-lab${!run?' needs-card':''}`}>
  <p className="lab-instruction">{!run?'길쭉한 용기의 물을 다른 그릇에 부어 봐요.':into==='cup'?'점선에 꼭 맞아요.':'넓은 용기에선 물이 낮아졌어요.'}</p>
  <DragBoard variant="cards" label="길쭉한 용기를 부을 그릇으로 끌어 놓아요. 누른 뒤 그릇을 눌러도 돼요."
   tokens={[{id:'tall',label:'길쭉한 용기',image:GLASS,placed:!!run,check:false}]} slots={[{id:'wide',label:'넓은 용기'},{id:'cup',label:'처음 컵'}]}
   onPlace={(_,slot)=>place(slot)} renderTargets={({picked,place:put})=><div className="lab-scene height-scene">
    {vessel('tall','길쭉한 용기')}
    {(['wide','cup'] as const).map(id=><button key={id} type="button" className={`lab-drop-zone ${picked?'is-awaiting':''}`} data-drop-slot={id} disabled={struck.includes(id==='cup'?'return':'wide')} aria-label={id==='cup'?'처음 컵에 붓기':'넓은 용기에 붓기'} onClick={()=>picked&&put(id)}>{vessel(id,id==='cup'?'처음 컵':'넓은 용기')}</button>)}
   </div>}/>
  {run?.phase==='seen'&&!solved&&<button type="button" className="secondary lab-reset" onClick={reset}>다시 부어 보기</button>}
 </div>;
}

/** S09-e: 물대포 마개 옆으로 공기가 샌다. 마개·물·통을 바꿔 끼우고 펌프를 눌러 본다. 고무 마개만 물이 뿜어 나간다.
 * 그림은 S09에서 조립한 물대포(물이 든 병·펌프·호스·노즐) 한 장을 그대로 쓰고, 마개·주전자·상자만 그 위에 얹는다. 뿜는 물은 쏠 때만 보인다. */
function StopperLab({reduced,struck,solved,closed,onTry}:Props){
 const [fit,setFit]=useState<string|null>(null),[run,start,reset]=useRun(reduced),busy=run?.phase==='busy';
 const tools=[{id:'more',label:'물 더 붓기',image:`${CANNON}jug.webp`},{id:'rubber',label:'고무 마개',image:`${CANNON}stopper-rubber.webp`},{id:'box',label:'종이 상자',image:`${CANNON}paper-box.webp`}];
 const place=(id:string)=>{if(busy||solved||struck.includes(id))return;reset();setFit(id);};
 const pump=()=>{if(!fit||busy||solved)return;playSound('air');start(fit,()=>onTry(fit));};
 const shot=run?.id==='rubber',leak=!!run&&!shot;
 return <div inert={closed||undefined} className={`challenge-hero hands-on-lab stopper-lab${!fit?' needs-card':''}`}>
  <p className="lab-instruction">{!fit?'하나를 골라 물대포에 써 보고 펌프를 눌러요.':!run?'펌프를 눌러 봐요.':shot?'물이 힘차게 뿜어 나갔어요.':fit==='box'?'종이 상자가 젖어 버렸어요.':'물은 그대로인데 마개 옆으로 공기가 새요.'}</p>
  <DragBoard variant="cards" label="고른 것을 물대포로 끌어 놓아요. 누른 뒤 물대포를 눌러도 돼요."
   tokens={tools.filter(t=>!struck.includes(t.id)).map(t=>({...t,placed:fit===t.id,check:false}))} slots={[{id:'cannon',label:'물대포'}]}
   onPlace={id=>place(id)} renderTargets={({picked,place:put})=><button type="button" className={`lab-scene stopper-scene ${picked?'is-awaiting':''}`} data-drop-slot="cannon" aria-label={picked?'물대포에 쓰기':'물대포'} onClick={()=>picked&&put('cannon')}>
    <span className={`lab-rig ${shot?'is-shot':''} ${busy?'is-pumping':''}`}>
     <img className="lab-cannon" src={`${CANNON}water-cannon.webp`} alt="" draggable={false}/>
     {fit==='box'?<img className={`lab-box ${leak?'is-soggy':''}`} src={`${CANNON}paper-box.webp`} alt="" draggable={false}/>
      :<img className="lab-stopper" src={`${CANNON}${fit==='rubber'?'stopper-rubber':'stopper-wood'}.webp`} alt="" draggable={false}/>}
     {fit==='more'&&<img className="lab-jug" src={`${CANNON}jug.webp`} alt="" draggable={false}/>}
     {leak&&fit!=='box'&&<img className="lab-puff" src={`${CANNON}puff.webp`} alt="" draggable={false}/>}
     {shot&&<img className="lab-splash" src={`${CANNON}splash.webp`} alt="" draggable={false}/>}
    </span>
   </button>}/>
  <button type="button" className="primary lab-pump" data-next-action={!!fit&&!run||undefined} disabled={!fit||busy||solved} onClick={pump}><img src="/assets/generated/air-pump.webp" alt="" draggable={false}/>펌프 누르기</button>
 </div>;
}

export function HandsOnLab(props:Props){
 return props.id==='S01-d'?<SqueegeeLab {...props}/>:props.id==='S06-a'?<WaterHeightLab {...props}/>:<StopperLab {...props}/>;
}
