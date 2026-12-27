// @vitest-environment node
import {describe,expect,it,vi} from 'vitest';

// Stand-ins for the browser: media elements that record play/pause, and a small DOM for the encounter layer.
class FakeAudio{src:string;volume=1;currentTime=0;paused=true;preload='';plays=0;constructor(src:string){this.src=src;}play(){this.paused=false;this.plays++;return Promise.resolve();}pause(){this.paused=true;}}
const g=globalThis as Record<string,unknown>;
g.document={hidden:false,addEventListener(){},removeEventListener(){}};
g.Audio=FakeAudio;
g.AudioContext=class{state='running';currentTime=0;destination={};resume(){return Promise.resolve();}suspend(){return Promise.resolve();}close(){return Promise.resolve();}createGain(){return {gain:{setTargetAtTime(){}},connect(){},disconnect(){}};}decodeAudioData(){return Promise.resolve({duration:60});}};
g.fetch=()=>new Promise(()=>{});

class El{ownerDocument:any;style={setProperty(){}};dataset:Record<string,string>={};hidden=false;textContent='';children:El[]=[];attrs:Record<string,string>={};
 listeners:Record<string,()=>void>={};clientWidth=800;clientHeight=600;isConnected=false;role='';type='';className='';innerHTML='';title='';namespaceURI='';
 classList={add(){},remove(){},contains:()=>false,toggle(){}};constructor(doc:any){this.ownerDocument=doc;}
 append(...n:El[]){this.children.push(...n);}remove(){}after(){}setAttribute(k:string,v:string){this.attrs[k]=v;}getAttribute(k:string){return this.attrs[k]??null;}
 addEventListener(t:string,fn:()=>void){this.listeners[t]=fn;}closest(){return null;}querySelector(){return null;}querySelectorAll(){return [];}contains(){return false;}
 getBoundingClientRect(){return {left:0,top:0,right:0,bottom:0,width:0,height:0};}getClientRects(){return [];}focus(){}}

describe('villain voice lines and map fight cues',()=>{
 it('fight cues play at their level under a voice; UI sounds play at ×0.4, card cues still wait',async()=>{
  const audio=await import('../src/services/audio');
  audio.updateAudio({muted:false,bgm:0,sfx:.4,voice:true,reducedMotion:false});audio.startAudio();
  audio.playSound('map-swing');
  audio.setMediaQuiet('line',true);
  audio.playSound('map-hit-1');audio.playSound('select');audio.playSound('card-reveal');
  const played=(name:string)=>created.filter(a=>a.src.endsWith(`/${name}.mp3`));
  expect(played('map-swing')[0].paused,'the voice starting does not cut the swing').toBe(false);
  expect(played('map-hit-1')[0].plays).toBe(1);
  expect(played('map-hit-1')[0].volume).toBeGreaterThanOrEqual(.4*.7);
  expect(played('select')).toHaveLength(1);expect(played('select')[0].volume,'a click under a voice: 0.4 × 1.53 × 0.4').toBeCloseTo(.4*1.53*.4);
  audio.setMediaQuiet('line',false);audio.playSound('select');expect(played('select')[0].volume,'back to its level').toBeCloseTo(.4*1.53);audio.setMediaQuiet('line',true);
  expect(played('card-reveal'),'card cues are not fight cues').toHaveLength(0);
  audio.setMediaQuiet('line',false);audio.stopAudio();
 });

 it('a hit or exit line starts 300 ms after its fight cue; a taunt at once',async()=>{
  vi.useFakeTimers();
  try{
   const {mountMapEncounters}=await import('../src/map-encounters.js');
   let clock=1000;
   const view={performance:{now:()=>clock},setTimeout:(fn:()=>void,ms:number)=>setTimeout(fn,ms),clearTimeout:(id:number)=>clearTimeout(id),addEventListener(){},HTMLElement:El,matchMedia:()=>({matches:false})};
   const doc:any={defaultView:view,hidden:false,activeElement:null,createElement:()=>new El(doc),createElementNS:()=>new El(doc),querySelector:()=>null,querySelectorAll:()=>[]};
   doc.head=new El(doc);
   const host=new El(doc),events:[number,string,string][]=[];
   const map=mountMapEncounters({host:host as never,stages:[{id:'0',name:'공방',x:100,y:100,lines:['도발!'],hit:['하나!','둘!'],finish:'퇴장!'}] as never,art:{left:'a.png'} as never,
    tone:(kind:string)=>events.push([clock,'sfx',kind]),say:(text:string)=>events.push([clock,'voice',text])});
   const all=(el:El):El[]=>[el,...el.children.flatMap(all)];
   const attack=all(host).find(el=>el.listeners.click)!;
   const advance=(ms:number)=>{clock+=ms;vi.advanceTimersByTime(ms);};
   const frame=()=>map.update({hero:{x:110,y:100},ally:null,project:(p:{x:number;y:number})=>p,scale:1,now:clock} as never);
   frame();
   expect(events.find(e=>e[1]==='voice')?.[2],'the taunt is read at once').toBe('도발!');
   for(let n=1;n<=3;n++){
    advance(3000);frame();events.length=0;attack.listeners.click();
    advance(90);
    const landed=events.find(e=>e[2]===(n===3?'finish':'hit'));
    expect(landed).toBeTruthy();expect(events.some(e=>e[1]==='voice')).toBe(false);
    advance(299);expect(events.some(e=>e[1]==='voice')).toBe(false);
    advance(1);
    const said=events.find(e=>e[1]==='voice')!;
    expect(said[2]).toBe(n===3?'퇴장!':['하나!','둘!'][n-1]);
    expect(said[0]-landed![0]).toBeGreaterThanOrEqual(300);
   }
   map.destroy();
  }finally{vi.useRealTimers();}
 });
});
const created:FakeAudio[]=[];
g.Audio=class extends FakeAudio{constructor(src:string){super(src);created.push(this);}};

describe('a villain bubble waits for its own voice',()=>{
 it('stays until 0.2 s after the line (6 s at most); without a voice the old time; the exit hits keep their time',async()=>{
  vi.useFakeTimers();
  try{
   const {mountMapEncounters}=await import('../src/map-encounters.js');
   for(const mode of ['voice','none','long'] as const){
    let clock=1000,talking=mode!=='none';
    const view={performance:{now:()=>clock},setTimeout:(fn:()=>void,ms:number)=>setTimeout(fn,ms),clearTimeout:(id:number)=>clearTimeout(id),addEventListener(){},HTMLElement:El,matchMedia:()=>({matches:false})};
    const doc:any={defaultView:view,hidden:false,activeElement:null,createElement:()=>new El(doc),createElementNS:()=>new El(doc),querySelector:()=>null,querySelectorAll:()=>[]};
    doc.head=new El(doc);
    const host=new El(doc);
    const map=mountMapEncounters({host:host as never,stages:[{id:'0',name:'공방',x:100,y:100,lines:['도발!']}] as never,art:{left:'a.png'} as never,speaking:()=>talking,say:()=>{}});
    const all=(el:El):El[]=>[el,...el.children.flatMap(all)];
    const bubble=all(host).find(el=>el.className==='map-encounter-say')!;
    const frame=()=>map.update({hero:{x:110,y:100},ally:null,project:(p:{x:number;y:number})=>p,scale:1,now:clock} as never);
    frame();expect(bubble.hidden).toBe(false);expect(bubble.textContent).toBe('도발!');
    clock+=2300;frame(); // the taunt bubble alone lasts 2.2 s
    expect(bubble.hidden,mode).toBe(mode==='none');
    if(mode==='voice'){talking=false;clock+=150;frame();expect(bubble.hidden,'0.2 s after the voice').toBe(false);clock+=100;frame();expect(bubble.hidden).toBe(true);}
    if(mode==='long'){clock=1000+5900;frame();expect(bubble.hidden).toBe(false);clock=1000+6050;frame();expect(bubble.hidden,'6 s at most').toBe(true);}
    map.destroy();
   }
  }finally{vi.useRealTimers();}
 });
});

describe('last hit and departure',()=>{
 it.each([
  {voice:true,calm:false,wait:0},{voice:true,calm:true,wait:0},
  {voice:false,calm:false,wait:0},{voice:false,calm:true,wait:0},
  {voice:true,calm:false,wait:1900},{voice:true,calm:true,wait:1900},
 ])('keeps the speaker until the end of the line (voice=$voice, reduced=$calm, queue=$wait)',async({voice,calm,wait})=>{
  vi.useFakeTimers();
  try{
   const {mountMapEncounters}=await import('../src/map-encounters.js');
   let clock=1000,talking=false;
   const view={performance:{now:()=>clock},setTimeout,clearTimeout,addEventListener(){},HTMLElement:El,matchMedia:()=>({matches:false})};
   const doc:any={defaultView:view,hidden:false,activeElement:null,createElement:()=>new El(doc),createElementNS:()=>new El(doc),querySelector:()=>null,querySelectorAll:()=>[]};
   doc.head=new El(doc);
   const host=new El(doc),saved=vi.fn(),exit=vi.fn();
   const map=mountMapEncounters({host:host as never,stages:[{id:'core',name:'코어',x:100,y:100,lines:['앗!'],finish:'돌려줄게!'}],
    progress:{core:2},onSave:saved,reduced:()=>calm,art:{left:'a.png',frames:6},
    tone:kind=>{if(kind==='exit')exit();},
    say:text=>{if(voice&&text==='돌려줄게!')setTimeout(()=>{talking=true;},wait);},speaking:text=>talking&&text==='돌려줄게!'});
   const all=(el:El):El[]=>[el,...el.children.flatMap(all)];
   const get=(name:string)=>all(host).find(el=>el.className==='map-encounter-'+name)!;
   const foe=get('foe'),bubble=get('say'),attack=get('attack');
   const step=(ms:number)=>{clock+=ms;vi.advanceTimersByTime(ms);map.update({hero:{x:110,y:100},project:p=>p,now:clock});};
   step(0);attack.listeners.click();step(90);
   expect(saved).toHaveBeenCalledWith({core:3});
   step(300);step(700);attack.listeners.click();
   const visible=()=>{expect(foe.hidden).toBe(false);expect(bubble.hidden).toBe(false);expect(foe.dataset.exited).toBe('false');expect(exit).not.toHaveBeenCalled();};
   visible();
   if(voice){
    if(wait)step(wait-700);
    step(wait?4730:3700);visible();talking=false;step(180);visible();step(30);
   }else{step(1740);visible();step(20);}
   if(!calm){
    expect(bubble.hidden).toBe(true);expect(foe.dataset.exited).toBe('true');
    step(580);expect(foe.hidden).toBe(false);step(30);
   }
   expect(foe.hidden).toBe(true);expect(saved).toHaveBeenCalledTimes(1);
   step(1000);expect(exit).toHaveBeenCalledTimes(1);
   map.destroy();
  }finally{vi.useRealTimers();}
 });
});
