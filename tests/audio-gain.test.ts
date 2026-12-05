// @vitest-environment node
import {describe,expect,it} from 'vitest';

// iPad Safari ignores media volume: with Web Audio running, every same-origin media element is routed once into its own GainNode
// and its level is set there; a foreign file keeps el.volume (_shared/AUDIO-REMAINING-FIX-20261206.md B).
class FakeAudio{src:string;currentSrc='';volume=1;currentTime=0;paused=true;ended=false;preload='';loop=false;dataset:Record<string,string>={};onended:null|(()=>void)=null;
 constructor(src:string){this.src=src;created.push(this);}
 play(){this.paused=false;return Promise.resolve();}pause(){this.paused=true;}}
class FakeParam{value=1;target:number|null=null;setValueAtTime(v:number){this.value=v;this.target=null;}setTargetAtTime(v:number){this.target=v;}cancelScheduledValues(){}}
class FakeGain{gain=new FakeParam();constructor(public context:FakeContext){}connect(){}disconnect(){}}
const sources=new Map<FakeAudio,FakeGain>();
class FakeContext{state='running';currentTime=0;destination={};
 createGain(){return new FakeGain(this);}
 createMediaElementSource(el:FakeAudio){if(sources.has(el))throw new Error('already connected');return {connect:(g:FakeGain)=>{sources.set(el,g);}};}
 resume(){return Promise.resolve();}close(){return Promise.resolve();}}
const created:FakeAudio[]=[];
const g=globalThis as Record<string,unknown>;
g.document={hidden:false,addEventListener(){},removeEventListener(){}};
g.location={href:'https://lab.test/',origin:'https://lab.test'};
g.Audio=FakeAudio;g.AudioContext=FakeContext;
// The loop file cannot be fetched here, so the main theme plays from a media element too.
g.fetch=()=>Promise.reject(new Error('offline'));
const settings={muted:false,bgm:.18,sfx:.4,voice:true,reducedMotion:false};
const level=(el:FakeAudio|undefined)=>{const gain=sources.get(el!)!.gain;return gain.target??gain.value;};

describe('media levels through a GainNode',()=>{
 it('music, effects and voices are set on their gain, ducking ramps it, el.volume stays 1',async()=>{
  const audio=await import('../src/services/audio');
  audio.updateAudio(settings);audio.startAudio();
  await new Promise(r=>setTimeout(r,0));
  const main=created.find(a=>a.src.endsWith('/main-theme.mp3'))!;
  const full=Math.min(1,settings.bgm*2.45);
  expect(level(main)).toBeCloseTo(full);expect(main.volume).toBe(1);
  audio.setMediaQuiet('line',true);
  expect(sources.get(main)!.gain.target,'a duck ramps the gain').toBeCloseTo(full*.78);expect(main.volume).toBe(1);
  audio.setMediaQuiet('line',false);
  audio.playSound('success');
  const success=created.find(a=>a.src.endsWith('/success.mp3'))!;
  expect(level(success)).toBeCloseTo(.4*1.53*1.1);expect(success.volume).toBe(1);
  audio.playSound('success');
  expect(created.filter(a=>a.src.endsWith('/success.mp3')),'one element, routed once').toHaveLength(1);
  const voice=new FakeAudio('/assets/audio/npc-elevenlabs/tori-1.mp3');
  audio.setLevel(voice as unknown as HTMLAudioElement,.8);
  expect(level(voice)).toBeCloseTo(.8);expect(voice.volume).toBe(1);
  const foreign=new FakeAudio('https://cdn.example.com/line.mp3');
  audio.setLevel(foreign as unknown as HTMLAudioElement,.8);
  expect(sources.has(foreign),'a foreign file is not routed (no CORS)').toBe(false);expect(foreign.volume).toBeCloseTo(.8);
  audio.stopAudio();
 });
});
