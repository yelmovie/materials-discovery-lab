import {useEffect,useRef,useState} from 'react';
import {DragBoard} from './DragBoard';
import {playSound} from '../services/audio';
import './hands-on-lab.css';

// 2026-12-25 새 의뢰 세 개를 손으로 푼다(S05-a 쇠구슬 방식). 학생이 해 본 행동이 곧 지금 있는 보기 번호(onTry)가 되어
// 같은 채점·도움말·「다시 도전」 별을 그대로 쓴다. 글을 읽고 고르는 보기는 띄우지 않는다.
export const handsOnIds=['S01-d','S06-a','S09-e'] as const;
// 카드 한 장만 빛나면 답을 알려 주게 된다: 처음엔 카드 줄 전체가 빛나고(needs-card), 맞는 카드·그릇은 첫 자리에 두지 않는다(밀대·물높이는 둘 중 둘째, 물대포는 셋 중 가운데). 한 자리만 누르면 셋을 다 풀 수 없다.
// closed: 틀린 뒤 「1 탐구」를 다시 보기 전까지 실험대가 닫힌다(ChallengePanel).
type Props={id:string;reduced:boolean;struck:string[];solved:boolean;closed?:boolean;onTry:(option:string)=>void};
const CANNON='/assets/generated/cannon/',GLASS='/assets/generated/lab-glass.webp';

function useRun(reduced:boolean){
 const [run,setRun]=useState<{id:string;phase:'busy'|'seen'}|null>(null),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 // 결과가 그림으로 다 보인 뒤에 채점한다.
 const start=(id:string,then:()=>void,duration=1500)=>{clearTimeout(timer.current);setRun({id,phase:'busy'});timer.current=setTimeout(()=>{setRun({id,phase:'seen'});then();},reduced?300:duration);};
 return [run,start,()=>setRun(null)] as const;
}

/** S01-d. The tool head and both water layers share the same glass coordinates.
 * A swipe controls the contact line. Dropping a part or tapping the pane completes
 * the same stroke, including for keyboard users. */
export const SQUEEGEE='/assets/generated/squeegee/';
const parts=[{id:'bar',label:'긴 막대'},{id:'blade',label:'얇은 날'}];
function SqueegeeLab({reduced,struck,solved,closed,onTry}:Props){
 const [run,start]=useRun(reduced);
 const busy=run?.phase==='busy',locked=closed||solved||busy;
 const swipe=useRef<{pointer:number;startY:number;height:number}|null>(null);
 const progress=useRef(0);
 const glass=useRef<HTMLSpanElement>(null);
 const moveTo=(fraction:number)=>{
  progress.current=fraction;
  glass.current?.style.setProperty('--stroke',fraction*100+'%');
 };
 const cancel=(pointer:number)=>{
  if(swipe.current?.pointer!==pointer)return;
  swipe.current=null;
  moveTo(0);
 };
 function place(id:string){
  if(locked||struck.includes(id))return;
  swipe.current=null;
  const ms=Math.round(1200*(1-progress.current));
  glass.current?.style.setProperty('--sweep-ms',ms+'ms');
  start(id,()=>{moveTo(0);onTry(id);},ms+280);
 }
 return <div className={`challenge-hero hands-on-lab squeegee-lab${!run?' needs-card':''}`} inert={locked||undefined}>
  <DragBoard variant="cards" label="부품을 골라 유리창을 아래로 쓸거나 눌러 보세요."
   tokens={parts.filter(p=>!struck.includes(p.id)).map(p=>({...p,image:SQUEEGEE+p.id+'-edge.webp',placed:run?.id===p.id,check:false}))}
   slots={[{id:'glass',label:'유리창',disabled:locked}]} onPlace={place}
   renderTargets={({picked,place:put})=>{
    const tool=picked??run?.id,seen=!picked&&run?.phase==='seen';
    const guide=seen?(tool==='blade'?'물기가 말끔히 걷혔어요.':'물방울이 군데군데 남았어요.')
     :busy?'밀대가 지나간 자리를 살펴봐요.':picked?'유리창을 아래로 쓸거나 톡 눌러요.':'밀대에 끼울 부품을 골라요.';
    return <>
     <p className="lab-instruction" role="status">{guide}</p>
     <button type="button" data-drop-slot="glass" disabled={locked}
      className={`lab-scene squeegee-glass${picked?' is-awaiting':''}${busy?' is-sweeping':''}${seen?' is-done':''}`}
      aria-label={picked?'유리창에 대고 밀기':seen?guide:'젖은 유리창'}
      onPointerDown={e=>{
       if(!picked||locked||swipe.current||e.button!==0||!glass.current)return;
       e.currentTarget.setPointerCapture(e.pointerId);
       swipe.current={pointer:e.pointerId,startY:e.clientY,height:glass.current.getBoundingClientRect().height};
      }}
      onPointerMove={e=>{
       const s=swipe.current;
       if(!s||s.pointer!==e.pointerId||reduced)return;
       // A stroke only removes water. Moving the finger back does not put it back.
       moveTo(Math.min(1,Math.max(progress.current,(e.clientY-s.startY)/s.height)));
      }}
      onPointerUp={e=>{
       if(swipe.current?.pointer!==e.pointerId)return;
       swipe.current=null;
       put('glass');
      }}
      onPointerCancel={e=>cancel(e.pointerId)} onLostPointerCapture={e=>cancel(e.pointerId)}
      onClick={()=>{if(picked&&!locked&&!swipe.current)put('glass');}}>
      <span className="lab-pane" aria-hidden="true">
       <img className="lab-window" src={SQUEEGEE+'window.webp'} alt="" draggable={false}/>
       <span className="lab-glass" ref={glass}>
        {tool==='bar'&&<img className="lab-traces" src={SQUEEGEE+'water.webp'} alt="" draggable={false}/>}
        <img className="lab-wet" src={SQUEEGEE+'water.webp'} alt="" draggable={false}/>
        {tool&&!seen&&<span className="lab-wiper">
         <img src={SQUEEGEE+tool+'.webp'} alt="" draggable={false}/>
        </span>}
       </span>
      </span>
     </button>
    </>;
   }}/>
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
