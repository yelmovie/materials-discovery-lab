import {useEffect,useRef,useState} from 'react';
import {DragBoard} from './DragBoard';
import {playSound} from '../services/audio';
import './hands-on-lab.css';

// 2026-12-25 새 의뢰 세 개를 손으로 푼다(S05-a 쇠구슬 방식). 학생이 해 본 행동이 곧 지금 있는 보기 번호(onTry)가 되어
// 같은 채점·도움말·「다시 도전」 별을 그대로 쓴다. 글을 읽고 고르는 보기는 띄우지 않는다. 그림은 이미 있는 것만 쓴다.
export const handsOnIds=['S01-d','S06-a','S09-e'] as const;
type Props={id:string;reduced:boolean;struck:string[];solved:boolean;onTry:(option:string)=>void};
const CARD='/assets/generated/cards/',CANNON='/assets/generated/cannon/',GLASS='/assets/generated/lab-glass.webp';

function useRun(reduced:boolean){
 const [run,setRun]=useState<{id:string;phase:'busy'|'seen'}|null>(null),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 // 결과가 그림으로 다 보인 뒤에 채점한다.
 const start=(id:string,then:()=>void)=>{clearTimeout(timer.current);setRun({id,phase:'busy'});timer.current=setTimeout(()=>{setRun({id,phase:'seen'});then();},reduced?300:1500);};
 return [run,start,()=>setRun(null)] as const;
}

/** S01-d: 얇은 날과 긴 막대를 젖은 유리에 대고 민다. 날은 휘어 붙어 물기를 걷고, 막대는 틈이 남아 물방울이 남는다. */
function SqueegeeLab({reduced,struck,solved,onTry}:Props){
 const [run,start]=useRun(reduced),busy=run?.phase==='busy';
 const parts=[{id:'blade',label:'얇은 날',image:`${CARD}maker-rubber-v.webp`},{id:'bar',label:'긴 막대',image:`${CARD}maker-metal-v.webp`}];
 const place=(id:string)=>{if(busy||solved||struck.includes(id))return;start(id,()=>onTry(id));};
 const used=run?.id,wiped=used==='blade'&&run?.phase==='seen';
 return <div className="challenge-hero hands-on-lab squeegee-lab">
  <p className="lab-instruction">{!run?'날이나 막대를 젖은 유리창에 대고 밀어 봐요.':used==='blade'?'날이 휘어 유리에 꼭 붙었어요.':'막대와 유리 사이에 틈이 남았어요.'}</p>
  <DragBoard variant="cards" guide={!run} label="부품을 유리창으로 끌어 놓아요. 부품을 누른 뒤 유리창을 눌러도 돼요."
   tokens={parts.map(p=>({...p,placed:used===p.id,check:false,next:!run&&!struck.includes(p.id)}))} slots={[{id:'glass',label:'젖은 유리창'}]}
   onPlace={id=>place(id)} renderTargets={({picked,place:put})=><button type="button" className={`lab-scene squeegee-glass ${picked?'is-awaiting':''} ${wiped?'is-wiped':''}`} data-drop-slot="glass" aria-label={picked?'유리창에 대고 밀기':'젖은 유리창'} onClick={()=>picked&&put('glass')}>
    <img className="lab-window" src={`${CANNON}window-clean.webp`} alt="" draggable={false}/>
    {[[18,22],[42,30],[66,20],[28,52],[56,58],[78,46],[36,74],[64,80]].map(([x,y],i)=><img key={i} className={`lab-drop ${used==='bar'&&run?.phase==='seen'&&i%2?'is-left':''}`} style={{left:`${x}%`,top:`${y}%`}} src={`${CARD}raindrop.webp`} alt="" draggable={false}/>)}
    {used&&<img className={`lab-wiper is-${used} ${busy?'is-sweeping':'is-done'}`} src={parts.find(p=>p.id===used)!.image} alt="" draggable={false}/>}
   </button>}/>
 </div>;
}

/** S06-a: 길쭉한 용기의 물을 처음 컵(점선)이나 넓은 용기에 다시 붓는다. 처음 컵에선 점선에 꼭 맞고, 넓은 용기에선 낮아진다. */
function WaterHeightLab({reduced,struck,solved,onTry}:Props){
 const [run,start,reset]=useRun(reduced),busy=run?.phase==='busy';
 const place=(slot:string)=>{const option=slot==='cup'?'return':'wide';if(busy||solved||struck.includes(option))return;playSound('pour');start(slot,()=>onTry(option));};
 // 물이 옮겨 간 곳: 처음 컵 = 점선 높이(60%), 넓은 용기 = 낮게(28%), 길쭉한 용기는 비어 간다.
 const into=run?.id,level=(vessel:string)=>vessel==='tall'?(into?0:82):vessel===into?(vessel==='cup'?60:28):0;
 const vessel=(id:string,name:string)=><div className={`lab-vessel vessel-${id} ${into===id?'is-filling':''}`}><div className="lab-water" style={{height:`${level(id)}%`}}/>{id==='cup'&&<i className="lab-line" aria-hidden="true"/>}<img src={GLASS} alt="" draggable={false}/><span>{name}</span></div>;
 return <div className="challenge-hero hands-on-lab height-lab">
  <p className="lab-instruction">{!run?'길쭉한 용기의 물을 다른 그릇에 부어 봐요.':into==='cup'?'점선에 꼭 맞아요.':'넓은 용기에선 물이 낮아졌어요.'}</p>
  <DragBoard variant="cards" guide={!run} label="길쭉한 용기를 부을 그릇으로 끌어 놓아요. 누른 뒤 그릇을 눌러도 돼요."
   tokens={[{id:'tall',label:'길쭉한 용기',image:GLASS,placed:!!run,check:false,next:!run}]} slots={[{id:'cup',label:'처음 컵'},{id:'wide',label:'넓은 용기'}]}
   onPlace={(_,slot)=>place(slot)} renderTargets={({picked,place:put})=><div className="lab-scene height-scene">
    {vessel('tall','길쭉한 용기')}
    {(['cup','wide'] as const).map(id=><button key={id} type="button" className={`lab-drop-zone ${picked?'is-awaiting':''}`} data-drop-slot={id} disabled={struck.includes(id==='cup'?'return':'wide')} aria-label={id==='cup'?'처음 컵에 붓기':'넓은 용기에 붓기'} onClick={()=>picked&&put(id)}>{vessel(id,id==='cup'?'처음 컵':'넓은 용기')}</button>)}
   </div>}/>
  {run?.phase==='seen'&&!solved&&<button type="button" className="secondary lab-reset" onClick={reset}>다시 부어 보기</button>}
 </div>;
}

/** S09-e: 물대포 마개 옆으로 공기가 샌다. 마개·물·통을 바꿔 끼우고 펌프를 눌러 본다. 고무 마개만 물이 뿜어 나간다. */
function StopperLab({reduced,struck,solved,onTry}:Props){
 const [fit,setFit]=useState<string|null>(null),[run,start,reset]=useRun(reduced),busy=run?.phase==='busy';
 const tools=[{id:'rubber',label:'고무 마개',image:`${CANNON}stopper-rubber.webp`},{id:'more',label:'물 더 붓기',image:`${CANNON}jug.webp`},{id:'box',label:'종이 상자',image:`${CANNON}paper-box.webp`}];
 const place=(id:string)=>{if(busy||solved||struck.includes(id))return;reset();setFit(id);};
 const pump=()=>{if(!fit||busy||solved)return;playSound('air');start(fit,()=>onTry(fit));};
 const shot=run?.id==='rubber',leak=!!run&&!shot;
 return <div className="challenge-hero hands-on-lab stopper-lab">
  <p className="lab-instruction">{!fit?'하나를 골라 물대포에 써 보고 펌프를 눌러요.':!run?'펌프를 눌러 봐요.':shot?'물이 힘차게 뿜어 나갔어요.':fit==='box'?'종이 상자가 젖어 버렸어요.':'마개 옆으로 공기가 새요.'}</p>
  <DragBoard variant="cards" guide={!fit} label="고른 것을 물대포로 끌어 놓아요. 누른 뒤 물대포를 눌러도 돼요."
   tokens={tools.map(t=>({...t,placed:fit===t.id,check:false,next:!fit&&!struck.includes(t.id)}))} slots={[{id:'cannon',label:'물대포'}]}
   onPlace={id=>place(id)} renderTargets={({picked,place:put})=><button type="button" className={`lab-scene stopper-scene ${picked?'is-awaiting':''}`} data-drop-slot="cannon" aria-label={picked?'물대포에 쓰기':'물대포'} onClick={()=>picked&&put('cannon')}>
    <span className="lab-rig">
     {fit!=='box'&&<img className="lab-stopper" src={`${CANNON}${fit==='rubber'?'stopper-rubber':'stopper-wood'}.webp`} alt="" draggable={false}/>}
     <img className={`lab-bottle ${fit==='box'?'is-box':''} ${leak&&fit==='box'?'is-soggy':''}`} src={`${CANNON}${fit==='box'?'paper-box':'bottle'}.webp`} alt="" draggable={false}/>
     {leak&&fit!=='box'&&<img className="lab-puff" src={`${CANNON}puff.webp`} alt="" draggable={false}/>}
    </span>
    {shot&&<img className="lab-splash" src={`${CANNON}splash.webp`} alt="" draggable={false}/>}
   </button>}/>
  <button type="button" className="primary lab-pump" data-next-action={!!fit&&!run||undefined} disabled={!fit||busy||solved} onClick={pump}><img src="/assets/generated/air-pump.webp" alt="" draggable={false}/>펌프 누르기</button>
 </div>;
}

export function HandsOnLab(props:Props){
 return props.id==='S01-d'?<SqueegeeLab {...props}/>:props.id==='S06-a'?<WaterHeightLab {...props}/>:<StopperLab {...props}/>;
}
