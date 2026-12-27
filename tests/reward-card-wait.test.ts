// @vitest-environment node
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';

// The shared card module is replaced by a recorder: this file only checks when the card is allowed to open.
const reveals:{index:number;at:number;close:()=>void}[]=[];
vi.mock('../src/reward-cards.js',()=>({createRewardCards:()=>({
 slotsHtml:()=>'',syncSlots(){},
 reveal:(index:number)=>new Promise<void>(close=>{reveals.push({index,at:Date.now(),close});}),
})}));

const g=globalThis as Record<string,unknown>;
const page={map:true,dialog:false,foe:false};
const speaker={hidden:false,dataset:{hit:'3'},getBoundingClientRect:()=>({left:90,top:80}),style:{getPropertyValue:()=> '57px'}};
g.document={hidden:false,addEventListener(){},removeEventListener(){},getElementById:()=>({inert:false}),
 querySelector:(selector:string)=>selector.startsWith('.map-encounter-foe')&&page.foe?speaker:selector==='.world-page'?(page.map?{}:null):selector==='dialog[open]'?(page.dialog?{}:null):null};
g.window=globalThis;
g.Audio=class{src='';volume=1;currentTime=0;paused=true;play(){this.paused=false;return Promise.resolve();}pause(){this.paused=true;}removeAttribute(){}load(){}};
g.AudioContext=undefined;
// 카드의 큰 그림. ready가 false면 아직 받는 중이다.
const art={ready:true};
g.Image=class{src='';get complete(){return art.ready;}};

describe('an achievement card waits for the villain\'s parting line',()=>{
 beforeEach(()=>{vi.useFakeTimers();vi.setSystemTime(100000);reveals.length=0;page.map=true;page.dialog=false;page.foe=false;speaker.hidden=false;art.ready=true;});
 afterEach(()=>{reveals.forEach(r=>r.close());vi.useRealTimers();});


 it.each([0,1,2])('does not reveal a card or hold the map after only %i hits',async hits=>{
  const {earnRewardCard,rewardCardDue}=await import('../src/reward-card-set');
  earnRewardCard('materials',{materials:hits},false);
  await vi.advanceTimersByTimeAsync(10000);
  expect(reveals).toHaveLength(0);expect(rewardCardDue()).toBe(false);
 });

 it('a picture that is still loading: the card waits for it, so it never opens empty; at most 8 s',async()=>{
  const {earnRewardCard,preloadRewardArt,rewardCardDue}=await import('../src/reward-card-set');
  preloadRewardArt(['invention','core','nobody']);art.ready=false;
  const t0=Date.now();
  earnRewardCard('invention',{invention:3},false);
  vi.advanceTimersByTime(3000);expect(reveals).toHaveLength(0);
  art.ready=true;vi.advanceTimersByTime(200);
  expect(reveals).toHaveLength(1);expect(reveals[0].index).toBe(4);reveals[0].close();await vi.advanceTimersByTimeAsync(0);
  art.ready=false;const t1=Date.now();
  earnRewardCard('core',{core:3},false);
  vi.advanceTimersByTime(7900);expect(reveals).toHaveLength(1);
  vi.advanceTimersByTime(300);expect(reveals,'a picture that never arrives cannot hold the card for ever').toHaveLength(2);expect(reveals[1].at-t1).toBeGreaterThanOrEqual(8000);expect(t1-t0).toBeLessThan(8000);
  reveals[1].close();await vi.advanceTimersByTimeAsync(0);expect(rewardCardDue()).toBe(false);
 });

 it('no voice (sound off): the card follows the exit animation as before',async()=>{
  const {earnRewardCard,rewardCardDue}=await import('../src/reward-card-set');
  const t0=Date.now();
  earnRewardCard('materials',{materials:3},false);
  vi.advanceTimersByTime(740);expect(reveals).toHaveLength(0);expect(rewardCardDue()).toBe(false);
  vi.advanceTimersByTime(160);
  expect(reveals).toHaveLength(1);expect(reveals[0].index).toBe(0);expect(reveals[0].at-t0).toBeGreaterThanOrEqual(760);
  expect(rewardCardDue(),'an open card holds the villains and the finale').toBe(true);
  reveals[0].close();await vi.advanceTimersByTimeAsync(0);
  expect(rewardCardDue()).toBe(false);
 });

 it.each([false,true])('does not cover a visible departing speaker with the reward (reduced=%s)',async reduced=>{
  const {earnRewardCard}=await import('../src/reward-card-set');
  page.foe=true;
  earnRewardCard('core',{core:3},reduced);
  await vi.advanceTimersByTimeAsync(reduced?2750:3350);
  expect(reveals).toHaveLength(0);
  speaker.hidden=true;
  await vi.advanceTimersByTimeAsync(130);
  expect(reveals).toHaveLength(1);expect(reveals[0].index).toBe(5);
  reveals[0].close();await vi.advanceTimersByTimeAsync(0);
 });

 it('a line that is being read: the card opens 360 ms after it ends, and the finale is held from the moment the bubble has gone',async()=>{
  const audio=await import('../src/services/audio');
  const {earnRewardCard,rewardCardDue}=await import('../src/reward-card-set');
  const t0=Date.now();
  earnRewardCard('properties',{properties:3},false);
  vi.advanceTimersByTime(300);audio.setMediaQuiet('line',true); // the parting line starts 0.3 s after the hit cue
  vi.advanceTimersByTime(2400);
  expect(reveals).toHaveLength(0);expect(rewardCardDue(),'the bubble (2.75 s) is still up: villains keep moving').toBe(false);
  vi.advanceTimersByTime(100);
  expect(rewardCardDue(),'from 2.75 s the finale (2.92 s) cannot slip in ahead of the card').toBe(true);
  vi.advanceTimersByTime(1700);expect(reveals).toHaveLength(0);
  audio.setMediaQuiet('line',false);const ended=Date.now();
  vi.advanceTimersByTime(300);expect(reveals,'not before the line has been over for 360 ms').toHaveLength(0);
  vi.advanceTimersByTime(300);
  expect(reveals).toHaveLength(1);expect(reveals[0].index).toBe(1);expect(reveals[0].at-ended).toBeGreaterThanOrEqual(360);expect(reveals[0].at-t0).toBeLessThan(8000);
  expect(rewardCardDue()).toBe(true);
  reveals[0].close();await vi.advanceTimersByTimeAsync(0);
  expect(rewardCardDue()).toBe(false);
 });

 it('a voice that never ends cannot keep the card for more than 8 s; an open dialog still goes first',async()=>{
  const audio=await import('../src/services/audio');
  const {earnRewardCard,rewardCardDue}=await import('../src/reward-card-set');
  const t0=Date.now();
  earnRewardCard('states',{states:3},false);
  audio.setMediaQuiet('dialogue',true);page.dialog=true;
  vi.advanceTimersByTime(7900);expect(reveals).toHaveLength(0);
  vi.advanceTimersByTime(600);
  expect(reveals,'the dialog is still open').toHaveLength(0);expect(rewardCardDue()).toBe(true);
  page.dialog=false;vi.advanceTimersByTime(400);
  expect(reveals).toHaveLength(1);expect(reveals[0].at-t0).toBeGreaterThanOrEqual(8000);
  audio.setMediaQuiet('dialogue',false);
 });

 it('leaving the map while the card waits: no reveal and nothing left blocking',async()=>{
  const audio=await import('../src/services/audio');
  const {earnRewardCard,rewardCardDue}=await import('../src/reward-card-set');
  earnRewardCard('air',{air:3},false);
  audio.setMediaQuiet('line',true);vi.advanceTimersByTime(3000);
  expect(rewardCardDue()).toBe(true);
  page.map=false;vi.advanceTimersByTime(200);
  expect(reveals).toHaveLength(0);expect(rewardCardDue()).toBe(false);
  audio.setMediaQuiet('line',false);
 });
});

describe('workshop recovery and villain cards use separate progress',()=>{
 it('completing a workshop lights it without crediting a villain defeat',async()=>{
  const {freshSave,reduceSave}=await import('../src/domain/model');
  const {challengesFor}=await import('../src/domain/challenges');
  const {ownedRewardCards}=await import('../src/reward-card-set');
  let s=freshSave();s.lastRoute='S01';s.checkpoints.inspected=['canopy','frame','handle'];s.predictions.umbrellaConclusion='many';
  for(const c of challengesFor('S01'))s=reduceSave(s,{type:'challenge',id:c.id,answer:[...c.answer]});
  s=reduceSave(s,{type:'complete',screen:'S01'});
  s=reduceSave(s,{type:'navigate',route:'S02'});s.checkpoints.matched=['canopy','frame','handle'];
  for(const c of challengesFor('S02'))s=reduceSave(s,{type:'challenge',id:c.id,answer:[...c.answer]});
  s=reduceSave(s,{type:'complete',screen:'S02'});
  expect(s.evidence.map(e=>e.id)).toEqual(['E01']);
  expect(s.mapHits).toEqual({});expect(ownedRewardCards(s.mapHits)).toEqual([false,false,false,false,false,false]);
  s=reduceSave(s,{type:'navigate',route:'world'});
  for(const hits of [1,2]){
   s=reduceSave(s,{type:'mapHit',id:'materials',hits});
   expect(ownedRewardCards(s.mapHits).some(Boolean)).toBe(false);
  }
  s=reduceSave(s,{type:'mapHit',id:'materials',hits:3});
  expect(ownedRewardCards(s.mapHits)).toEqual([true,false,false,false,false,false]);
  const {decodeSave}=await import('../src/services/storage');
  const restored=decodeSave(JSON.stringify(s));
  expect(restored.mapHits).toEqual({materials:3});
  expect(ownedRewardCards(restored.mapHits)).toEqual(ownedRewardCards(s.mapHits));
  expect(reduceSave(restored,{type:'mapHit',id:'materials',hits:3})).toEqual(restored);
 });
 it('finishing all workshops and the core does not manufacture the six defeat cards',async()=>{
  const {freshSave,demoSave,reduceSave}=await import('../src/domain/model');
  const {ownedRewardCards}=await import('../src/reward-card-set');
  const s=reduceSave(demoSave(freshSave().settings),{type:'core'});
  expect(s.evidence).toHaveLength(5);expect(s.coreComplete).toBe(true);
  expect(ownedRewardCards(s.mapHits)).toEqual([false,false,false,false,false,false]);
 });
});
