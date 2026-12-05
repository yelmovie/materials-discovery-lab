import {voiceOff as voiceSwitchOff,type Settings} from '../domain/model';
export type Sound='select'|'drop'|'success'|'hint'|'experiment'|'pour'|'air'|'retry'|LabSound|MapSound|CardSound|OpenSound;
// Activity cues added 2026-12-01 (CC0, same library): an observation goes into the record, an order is handed over, a wood block lands in a glass, a steel marble lands in a glass bowl.
export type LabSound='record'|'deliver'|'knock'|'clink';
// Map villain cues (CC0, see assets/CREDITS.md): swing, three material hits, exit, entrance, bump and the all-clear jingle.
export type MapSound='map-swing'|'map-hit-1'|'map-hit-2'|'map-hit-3'|'map-exit'|'map-appear'|'map-bump'|'map-victory';
// Achievement card cues (CC0, same library): fly in, reveal (the rarest cards use the longer jingle), land in the slot, full set.
export type CardSound='card-whoosh'|'card-reveal'|'card-epic'|'card-slot'|'card-complete';
// A workshop comes back on the map (CC0, same library): a soft latch, then a small bell.
export type OpenSound='open-door'|'open-shine';
// Levels bring the library files near the Kenney UI sounds; the entrance stays soft.
// 2026-12-05 earshot check: hint, card-slot, record, success and map-swing set so every effect plays within +-2 LU of the others
// (docs/reviews/SCORE-20261205.md, sound check). Footsteps and the villain entrance stay under that on purpose.
// 2026-12-06: the wrong-answer pluck sat 5.2 LU (max-M) under the success chime; retry 1.6 brings it 1.1 LU under (docs/reviews/AUDIO-FIX-20261206.md).
// Sounds that are the very same recording share one file (D5): the S05 wood block is the map's first knock.
const sameFile:Partial<Record<Sound,string>>={knock:'map-hit-1'};
const levels:Partial<Record<Sound,number>>={retry:1.6,hint:.55,'card-slot':.8,success:1.1,'map-swing':1.1,record:.72,deliver:.8,knock:.9,'map-hit-2':.85,'map-exit':.8,'map-appear':.55,'map-bump':.6,'map-victory':.75,'card-epic':.8,'card-complete':.75,'open-door':.9,'open-shine':.8};
let context:AudioContext|null=null,started=false;
// Why the music is ducked: one name tag per voice player or clip ('line', 'dialogue', 'story', 'ending', 'clip').
// It comes back only when every tag is gone, so a voice that ends never lifts the music under another one that is still speaking.
const quietTags=new Set<string>();
// iPad Safari ignores HTMLMediaElement.volume (_shared/AUDIO-REMAINING-FIX-20261206.md B). A same-origin media element is routed once
// through the shared context into its own GainNode, and its level is set there (0.24 s ramp when asked). False: no context yet, a foreign file
// or the routing failed, so the caller keeps using el.volume.
const routed=new WeakMap<HTMLMediaElement,GainNode>();
function setGain(el:HTMLMediaElement,level:number,ramp=false){
 const c=context;if(!c)return false;
 let gain=routed.get(el);
 if(gain&&gain.context!==c)return false;
 // Routed only while the context runs: a suspended one would hold a routed element silent until the first touch.
 if(!gain){if(c.state!=='running')return false;
  try{if(new URL(el.currentSrc||el.src,location.href).origin!==location.origin)return false;
   gain=c.createGain();c.createMediaElementSource(el).connect(gain);gain.connect(c.destination);routed.set(el,gain);el.volume=1;}catch{return false;}
 }
 gain.gain.cancelScheduledValues(c.currentTime);
 if(ramp)gain.gain.setTargetAtTime(level,c.currentTime,.08);else gain.gain.setValueAtTime(level,c.currentTime);
 return true;
}
/** Sets a voice or effect element's level: through its GainNode where Web Audio runs, else el.volume. */
export function setLevel(el:HTMLMediaElement,level:number){if(!setGain(el,level))el.volume=level;}
const quiet=()=>quietTags.size>0;
export type Music='main'|'finale';
// Suno tracks (references/suno). The main theme loops; the finale plays once and then rests.
const musicFiles:Record<Music,string>={main:'/assets/audio/bgm/main-theme.mp3',finale:'/assets/audio/bgm/finale.mp3'};
let music:HTMLAudioElement|null=null,track:Music='main',finaleDone=false;
// The map finale dialog (map-finale.js) borrows the finale song while it is open; `track` keeps the screen's own choice.
let mapFinale=false;
const nowPlaying=():Music=>mapFinale?'finale':track;
// The finale has played to its end while its screen or dialog is still shown: the main theme carries on at AFTER_FINALE of its level instead of silence.
// 2026-12-05 mix standard (_shared/AUDIO-MIX-STANDARD-20261205.md): music stays 6-8 LU under the voices also after the finale, so no extra cut.
const AFTER_FINALE=1;
const afterFinale=()=>nowPlaying()==='finale'&&finaleDone;
// main-theme.mp3 is cut to 26 bars (103.7 BPM) with the ring-out and pickup folded over the joint
// (docs/SUNO-BGM-PROMPTS.md). Web Audio loops those exact samples; <audio loop> would leave a gap.
const LOOP={start:11616/48000,end:2900786/48000};
let loopBuffer:AudioBuffer|null=null,loopLoad:Promise<void>|null=null,loopSource:AudioBufferSourceNode|null=null,loopGain:GainNode|null=null,loopFailed=false;
// 2026-12-05 mix standard, measured with earshot (docs/reviews/SCORE-20261205.md): at the default bgm .18 the music sits 6-8 LU under the voices,
// 8-10 LU under them while a voice ducks it (x.78), and is silent (faded) while a concept clip or story film plays.
const MUSIC_GAIN=2.45,DUCK=.78,FILM_TAGS=['clip','film'];
// The music went up 3.7 dB for that, so every effect goes up the same: effects keep their old place against the music and stay 6+ LU under the voices.
const SFX_GAIN=1.53;
const musicVolume=()=>FILM_TAGS.some(t=>quietTags.has(t))?0:Math.min(1,settings.bgm*MUSIC_GAIN)*(quiet()?DUCK:1)*(afterFinale()?AFTER_FINALE:1);
function stopLoop(){if(!loopSource)return;try{loopSource.stop();}catch{}loopSource.disconnect();loopSource=null;}
let settings:Settings={muted:false,bgm:.18,sfx:.4,voice:true,reducedMotion:false};
const activeCues=new Set<{osc:OscillatorNode;gain:GainNode}>();
const players=new Map<Sound,HTMLAudioElement>();
// Map villain fight cues keep playing under a character voice; a voice never mutes or drops them. Card cues are not map cues.
const fightCue=(name:Sound)=>name.startsWith('map-');
// Three effect lanes. Fight and reward cues (map-, card-, open-) sound together, four at most; a UI sound or a footstep never stops them.
// UI sounds (click, right, wrong, drop, hint, tools) are one at a time and only replace each other. Footsteps and the jump are a lane of their own (playMove).
const rewardCue=(name:Sound)=>/^(map|card|open)-/.test(name);
const REWARD_VOICES=4;
const startedAt=new Map<Sound,number>();
// The activity-complete chime (App finish()) rings out under the concept clip that opens with it and under that clip's first caption voice.
let kept:Sound|null=null;
/** 'ui': a new UI sound replaces the last one. 'voice': a voice starts, only fight cues go on. 'all': mute, a hidden tab, the map finale. */
function stopEffects(scope:'all'|'ui'|'voice'='all'){
 for(const {osc,gain} of activeCues){osc.onended=null;try{osc.stop();}catch{}osc.disconnect();gain.disconnect();}activeCues.clear();
 players.forEach((a,name)=>{if(scope==='ui'&&rewardCue(name)||scope==='voice'&&(fightCue(name)||name===kept))return;a.pause();a.currentTime=0;});
 if(scope!=='voice')kept=null;
 if(scope==='all')stopMoves();
}
// Footsteps (map, sample walkway) and the walkway jump. They go through Web Audio, so their level is exact also where a media element's volume is fixed.
export type Move='step'|'jump';
const moveFiles:Record<Move,string[]>={step:['/assets/audio/step-1.mp3','/assets/audio/step-2.mp3'],jump:['/assets/audio/jump.mp3']};
// Times the effect volume: a step is a little under the music (0.16 at the default 0.4), halved under a voice.
const moveLevels:Record<Move,number>={step:.4,jump:.67};
const moveBuffers=new Map<string,AudioBuffer>(),moveSources=new Set<AudioBufferSourceNode>();
let moveLoad:Promise<unknown>|null=null,moveTurn=0;
function stopMoves(){moveSources.forEach(src=>{src.onended=null;try{src.stop();}catch{}src.disconnect();});moveSources.clear();}
function syncMusic(){
 const off=!started||settings.muted||settings.bgm===0,c=context,song:Music=afterFinale()?'main':nowPlaying();
 // Main theme: a sample-exact Web Audio loop. A hidden tab suspends the context, so it resumes in place.
 if(off||song!=='main'||!c||loopFailed)stopLoop();
 else{
  if(!loopGain){loopGain=c.createGain();loopGain.connect(c.destination);}
  // Ducked under character voices and concept clips instead of stopping. A loop that starts now starts at its level.
  if(loopSource)loopGain.gain.setTargetAtTime(musicVolume(),c.currentTime,.08);else{loopGain.gain.cancelScheduledValues(c.currentTime);loopGain.gain.setValueAtTime(musicVolume(),c.currentTime);}
  if(!loopSource&&loopBuffer){const src=c.createBufferSource();src.buffer=loopBuffer;src.loop=true;src.loopStart=LOOP.start;src.loopEnd=Math.min(LOOP.end,loopBuffer.duration);src.connect(loopGain);src.start();loopSource=src;}
 }
 // The loop file is fetched as soon as music may play, also while the finale is on: the theme then follows the song without a gap on a page that opened at the certificate.
 if(!off&&c&&!loopFailed&&!loopBuffer&&!loopLoad)loopLoad=fetch(musicFiles.main).then(r=>{if(!r.ok)throw new Error(String(r.status));return r.arrayBuffer();}).then(b=>c.decodeAudioData(b)).then(b=>{loopBuffer=b;}).catch(()=>{loopFailed=true;}).finally(()=>{loopLoad=null;syncMusic();});
 // Finale (and the main theme if Web Audio cannot decode it) use a media element.
 const element=song==='finale'?'finale':loopFailed||!c?'main':null;
 if(off||document.hidden||!element||element==='finale'&&finaleDone){music?.pause();return;}
 if(!music||music.dataset.track!==element){music?.pause();music=new Audio(musicFiles[element]);music.dataset.track=element;music.loop=element==='main';music.preload='auto';music.onended=()=>{if(nowPlaying()==='finale'){finaleDone=true;syncMusic();}};}
 setMusicVolume(music,musicVolume());
 if(music.paused)void music.play().catch(()=>{});
}
// The song element follows a duck or its return over about 0.2 s, like the Web Audio main theme. A paused element (about to start) takes its level at once.
const FADE_MS=200;let fade=0;
function setMusicVolume(a:HTMLAudioElement,target:number){
 if(fade)cancelAnimationFrame(fade);fade=0;
 if(setGain(a,target,!a.paused))return;
 if(a.paused||typeof requestAnimationFrame!=='function'||Math.abs(a.volume-target)<.002){a.volume=target;return;}
 const from=a.volume,start=performance.now();
 const step=(now:number)=>{const k=Math.min(1,Math.max(0,(now-start)/FADE_MS));a.volume=Math.min(1,Math.max(0,from+(target-from)*k));fade=k<1?requestAnimationFrame(step):0;};
 fade=requestAnimationFrame(step);
}
function sync(){syncMusic();if(settings.muted||settings.sfx===0||document.hidden)stopEffects();}
/** One footstep or jump. Steps take the two files in turn at a slightly different speed each time. It never stops another sound;
 * false when nothing was played (sound or effects off, hidden tab, map finale, files still loading). */
export function playMove(kind:Move){
 const c=context;
 if(!started||settings.muted||settings.sfx===0||document.hidden||mapFinale||!c||c.state!=='running')return false;
 moveLoad??=Promise.all(Object.values(moveFiles).flat().map(file=>fetch(file).then(r=>{if(!r.ok)throw new Error(String(r.status));return r.arrayBuffer();}).then(b=>c.decodeAudioData(b)).then(b=>{moveBuffers.set(file,b);}).catch(()=>{})));
 const files=moveFiles[kind],buffer=moveBuffers.get(files[kind==='step'?moveTurn%files.length:0]);if(!buffer)return false;
 if(kind==='step')moveTurn++;
 const src=c.createBufferSource(),gain=c.createGain();
 src.buffer=buffer;src.playbackRate.value=kind==='step'?.94+Math.random()*.12:1;gain.gain.value=settings.sfx*SFX_GAIN*moveLevels[kind]*(quiet()?.5:1);
 src.connect(gain);gain.connect(c.destination);moveSources.add(src);src.onended=()=>{moveSources.delete(src);src.disconnect();gain.disconnect();};src.start();
 return true;
}
// The finale always starts from its first bar, also when it was left half-way.
function restartFinale(){finaleDone=false;if(music?.dataset.track==='finale'){music.pause();music.currentTime=0;}}
export function setMusic(next:Music){if(next===track)return;track=next;if(next==='finale'&&!mapFinale)restartFinale();sync();}
function visibility(){sync();if(document.hidden){stopEffects();if(context?.state==='running')void context.suspend().catch(()=>{});}else if(started&&context?.state==='suspended')void context.resume().catch(()=>{});}
const voiceOff=new Set<()=>void>();
/** Voice players that are not tied to a component (services/lineVoice.ts) register here: turning sound or the voice switch off stops their line at once. */
export function onVoiceOff(stop:()=>void){voiceOff.add(stop);}
export function updateAudio(value:Settings){settings=value;if(voiceMuted())voiceOff.forEach(stop=>stop());sync();}
// One character voice at a time across the players (line, dialogue, story, ending): the one that starts stops the others.
const voices=new Map<string,()=>void>();
/** A voice player calls this with its stop function when it starts a voice, and with null when that voice is over. */
export function voiceTurn(tag:string,stop:(()=>void)|null){if(!stop){voices.delete(tag);return;}voices.forEach((other,name)=>{if(name!==tag)other();});voices.set(tag,stop);}
/** Duck the music under a voice or clip. Each player holds its own tag and must let go of it when it ends, stops or fails. */
export function setMediaQuiet(tag:string,value:boolean){if(value===quietTags.has(tag))return;if(value){quietTags.add(tag);stopEffects('voice');}else quietTags.delete(tag);sync();}
/** True while any voice or clip holds the music down (effects other than fight cues stay silent then). */
export const mediaQuiet=quiet;
// map-finale.js announces its dialog: the finale song starts over while it is open (the film stays muted) and the main theme returns when it closes.
// Effects stop first, so the last card sound or the all-clear jingle does not run into the song.
function mapFinaleChange(event:Event){
 const open=!!(event as CustomEvent<{open?:boolean}>).detail?.open;if(open===mapFinale)return;
 mapFinale=open;
 if(open){stopEffects();restartFinale();}
 sync();
}
/** `keep`: this UI sound is not cut by a voice or clip that starts while it sounds (the next UI sound still replaces it). */
// Under a voice or clip a UI sound still plays at UI_UNDER_VOICE of its level; card and workshop cues wait as before, fight cues are not ducked.
const UI_UNDER_VOICE=.4;
export function playSound(name:Sound,keep=false){if(!started||settings.muted||settings.sfx===0||document.hidden||quiet()&&rewardCue(name)&&!fightCue(name))return;
 const duck=quiet()&&!rewardCue(name)?UI_UNDER_VOICE:1;
 if(rewardCue(name)){
  // The oldest cue makes room when four others are still sounding.
  const live=[...players].filter(([other,a])=>other!==name&&rewardCue(other)&&!a.paused&&!a.ended).sort((x,y)=>(startedAt.get(x[0])??0)-(startedAt.get(y[0])??0));
  while(live.length>=REWARD_VOICES){const a=live.shift()![1];a.pause();a.currentTime=0;}
 }else{stopEffects('ui');if(keep)kept=name;}
 if((name==='pour'||name==='air')&&context?.state==='running'){const c=context;[0,.075,.15].forEach((delay,i)=>{const osc=c.createOscillator(),gain=c.createGain(),t=c.currentTime+delay;osc.type='sine';osc.frequency.setValueAtTime(name==='pour'?420+i*140:720-i*140,t);osc.frequency.exponentialRampToValueAtTime(name==='pour'?700+i*90:300,t+.14);gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(settings.sfx*SFX_GAIN*.09*duck,t+.008);gain.gain.exponentialRampToValueAtTime(.0001,t+.16);osc.connect(gain);gain.connect(c.destination);const node={osc,gain};activeCues.add(node);osc.onended=()=>{activeCues.delete(node);osc.disconnect();gain.disconnect();};osc.start(t);osc.stop(t+.18);});return;}let a=players.get(name);if(!a){a=new Audio(`/assets/audio/${sameFile[name]??name}.mp3`);a.preload='none';players.set(name,a);}else a.currentTime=0;
 startedAt.set(name,performance.now());setLevel(a,Math.min(1,settings.sfx*SFX_GAIN*(levels[name]??1)*duck));void a.play().catch(()=>{});}
export function startAudio(){if(!started){document.addEventListener('visibilitychange',visibility);document.addEventListener('map-finale',mapFinaleChange);}started=true;try{if(!context)context=new AudioContext();if(context.state==='suspended')void context.resume().catch(()=>{});}catch{/* Silent play retains all visual feedback. */}sync();}
export function clickSound(success=false,keep=false){playSound(success?'success':'select',keep);}
/** True while an effect that was started is still sounding (`limit` ms at most, in case its end is never reported). */
export function soundPlaying(name:Sound,limit=4000){const a=players.get(name);return !!a&&!a.paused&&!a.ended&&performance.now()-(startedAt.get(name)??0)<limit;}
/** A workshop is seen restored on the map: the latch, then the bell 0.12 s later. */
export function playOpen(){playSound('open-door');setTimeout(()=>playSound('open-shine'),120);}
export function stopAudio(){document.removeEventListener('visibilitychange',visibility);document.removeEventListener('map-finale',mapFinaleChange);stopEffects();players.clear();startedAt.clear();kept=null;voices.clear();moveLoad=null;music?.pause();music=null;stopLoop();loopGain=null;if(context)void context.close().catch(()=>{});context=null;started=false;quietTags.clear();mapFinale=false;}
// Character lines (services/lineVoice.ts) follow the mute and the voice switch, not the effect switch.
export const voiceMuted=()=>voiceSwitchOff(settings);
