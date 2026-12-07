import {describe,it,expect} from 'vitest';
import {freshSave,demoSave,reduceSave,canAccess,canComplete,currentPass,canFinalize,designReady,makeObservation,requiredLinks,tests,evaluateTest,resultFor,transfer,airTrial,comparableAir,type Save,type Part} from '../src/domain/model';
import {clearSave,decodeSave,loadSave,persist,persistIfUnchanged,RECOVERY_KEY,SAVE_KEY,type StorageLike} from '../src/services/storage';
import {challenges,challengesFor} from '../src/domain/challenges';
import {sessionReducer} from '../src/state/GameContext';

function ready():Save{const s=demoSave(freshSave().settings);s.origin='student';s.observations=s.observations.map(o=>({...o,origin:'student'}));s.evidence=s.evidence.map(e=>({...e,origin:'student'}));s.lastRoute='S10';s.challengeResults=challenges.map(c=>({id:c.id,answer:[...c.answer]}));return s;}
function material(s:Save,part:Part,sampleId:string){let n=reduceSave(s,{type:'material',part,sampleId});for(const e of requiredLinks[part])n=reduceSave(n,{type:'link',part,id:makeObservation(e,sampleId,'student').id,enabled:true});return n;}
function runAll(s:Save){return tests.reduce((n,testId)=>reduceSave(n,{type:'test',testId,revision:n.design.revision,attemptId:n.design.attemptId}),s);}
class Memory implements StorageLike {data=new Map<string,string>();getItem(k:string){return this.data.get(k)??null;}setItem(k:string,v:string){this.data.set(k,v);}removeItem(k:string){this.data.delete(k);}}
describe('progress and evidence',()=>{
 it('requires two validated transfer tasks and rejects guessing, skipping and wrong-route answers',()=>{
  let s=reduceSave(freshSave(),{type:'navigate',route:'S01'});const [first,second]=challengesFor('S01');
  s=reduceSave(s,{type:'challenge',id:first.id,answer:first.answer});expect(s.challengeResults).toEqual([]);
  for(const part of ['canopy','frame','handle'] as const)s=reduceSave(s,{type:'inspect',part});
  expect(canComplete(s,'S01')).toBe(false);s=reduceSave(s,{type:'challenge',id:second.id,answer:second.answer});expect(s.challengeResults).toEqual([]);
  s=reduceSave(s,{type:'challenge',id:first.id,answer:['color']});expect(s.challengeResults).toEqual([]);
  s=reduceSave(s,{type:'challenge',id:'S02-a',answer:challengesFor('S02')[0].answer});expect(s.challengeResults).toEqual([]);
  s=reduceSave(s,{type:'challenge',id:first.id,answer:first.answer});expect(canComplete(s,'S01')).toBe(false);
  s=reduceSave(s,{type:'challenge',id:second.id,answer:['body:metal','eraser:rubber','band:wood']});expect(s.challengeResults).toHaveLength(1);
  s=reduceSave(s,{type:'challenge',id:second.id,answer:second.answer});expect(s.challengeResults).toHaveLength(2);
  s=reduceSave(s,{type:'challenge',id:second.id,answer:second.answer});expect(s.challengeResults).toHaveLength(2);
  // 2026-11-30 새 적용 문항: 부품 고르기(S01-d) → 근거 성질 고르기(S01-e). 건너뛰기·오답은 기록되지 않는다.
  expect(canComplete(s,'S01')).toBe(false);
  s=reduceSave(s,{type:'challenge',id:'S01-e',answer:['bend']});expect(s.challengeResults).toHaveLength(2);
  s=reduceSave(s,{type:'challenge',id:'S01-d',answer:['bar']});expect(s.challengeResults).toHaveLength(2);
  s=reduceSave(s,{type:'challenge',id:'S01-d',answer:['blade']});expect(canComplete(s,'S01')).toBe(false);
  s=reduceSave(s,{type:'challenge',id:'S01-e',answer:['color']});expect(s.challengeResults).toHaveLength(3);
  s=reduceSave(s,{type:'challenge',id:'S01-e',answer:['bend']});expect(canComplete(s,'S01')).toBe(true);
  expect(decodeSave(JSON.stringify(s)).challengeResults).toEqual(s.challengeResults);
 });
 it('keeps material names out of the unfamiliar-object task and narrows the pencil wording to this example',()=>{
  const [a,c,d,e]=challengesFor('S01');
  expect([a.prompt,c.prompt].every(text=>text.includes('이 예시 연필'))).toBe(true);
  expect(a.options.map(o=>o.id)).toEqual(['parts','color','name']);expect(a.answer).toEqual(['parts']);
  for(const text of [d.prompt,e.prompt,...d.options.map(o=>o.label),...e.options.map(o=>o.label)])expect(text).not.toMatch(/금속|나무|고무|플라스틱|유리(?!창|에)|천|쇠|비닐|흑연/);
  expect(d.options).toHaveLength(2);expect(e.answer).toHaveLength(1);
  // The reason step names the part picked in the step before it.
  expect(e.prompt).toContain(d.options.find(o=>o.id===d.answer[0])!.label.split(':')[0]);
  // A learner who finished S01 before this task keeps the finished activity and the earlier answers.
  const old=reduceSave(freshSave(),{type:'navigate',route:'S01'});old.completedScreens=['S01'];old.checkpoints.inspected=['canopy','frame','handle'];old.challengeResults=[a,c].map(x=>({id:x.id,answer:[...x.answer]}));
  const restored=decodeSave(JSON.stringify(old));expect(restored.completedScreens).toEqual(['S01']);expect(restored.challengeResults).toHaveLength(2);expect(canAccess(restored,'S02')).toBe(true);
 });
 it('blocks later screens and forged URL progression',()=>{let s=freshSave();for(const route of ['S02','S05','S09','S10'] as const){expect(canAccess(s,route)).toBe(false);s=reduceSave(s,{type:'navigate',route});expect(s.lastRoute).toBe('home');}expect(canAccess(s,'S01')).toBe(true);});
 it('keeps final panels off ordinary activities, including after reload',()=>{
  const s=reduceSave(freshSave(),{type:'navigate',route:'S01'});
  for(const route of ['home','world','S01'] as const)for(const phase of ['report','core','ending','certificate'] as const)expect(canAccess(s,route,phase)).toBe(false);
  expect(reduceSave(s,{type:'navigate',route:'S01',phase:'certificate'}).lastPhase).toBe('activity');
  const restored=decodeSave(JSON.stringify({...s,lastPhase:'certificate'}));
  expect([restored.lastRoute,restored.lastPhase]).toEqual(['S01','activity']);
 });
 it('opens the certificate only after the core is actually restored',()=>{
  let s=ready();s.reportedRevision=null;
  expect(canAccess(s,'S10','report')).toBe(true);expect(canAccess(s,'S10','core')).toBe(false);
  s=reduceSave(s,{type:'report'});
  expect(canAccess(s,'S10','core')).toBe(true);
  for(const phase of ['ending','certificate'] as const){expect(canAccess(s,'S10',phase)).toBe(false);expect(reduceSave(s,{type:'navigate',route:'S10',phase}).lastPhase).toBe('activity');}
  s=reduceSave(s,{type:'navigate',route:'S10',phase:'core'});s=reduceSave(s,{type:'core'});
  expect(s.completionArchive).toHaveLength(1);
  expect(canAccess(s,'S10','ending')).toBe(true);expect(canAccess(s,'S10','certificate')).toBe(true);
 });
 it('requires all inspected parts before completion and matching own evidence',()=>{let s=reduceSave(freshSave(),{type:'navigate',route:'S01'});s=reduceSave(s,{type:'complete',screen:'S01'});expect(s.completedScreens).toEqual([]);for(const part of ['canopy','frame','handle'] as const)s=reduceSave(s,{type:'inspect',part});expect(canComplete(s,'S01')).toBe(false);for(const c of challengesFor('S01'))s=reduceSave(s,{type:'challenge',id:c.id,answer:c.answer});expect(canComplete(s,'S01')).toBe(true);s=reduceSave(s,{type:'complete',screen:'S01'});s=reduceSave(s,{type:'navigate',route:'S02'});s=reduceSave(s,{type:'match',part:'canopy',material:'천',evidence:'frame'});expect(s.checkpoints.matched).toEqual([]);s=reduceSave(s,{type:'match',part:'canopy',material:'플라스틱',evidence:'canopy'});expect(s.checkpoints.matched).toEqual([]);});
 it('does not duplicate chapter rewards or erase previous records',()=>{let s=ready();s=reduceSave(s,{type:'complete',screen:'S10'});s=reduceSave(s,{type:'complete',screen:'S10'});expect(s.evidence).toHaveLength(5);const archive=reduceSave(reduceSave(s,{type:'report'}),{type:'core'});const restarted=reduceSave(archive,{type:'newDesign'});expect(restarted.evidence).toHaveLength(5);expect(restarted.completedScreens).toHaveLength(10);expect(restarted.completionArchive).toHaveLength(1);expect(currentPass(restarted)).toBe(false);});
});
describe('controlled experiments',()=>{
 it('conserves every unit over varied rates, capacities, and partial transfers',()=>{let v=[1000,0,0];let seed=41;for(let i=0;i<10000;i++){seed=(seed*1664525+1013904223)>>>0;const from=seed%3,to=(seed>>>8)%3,request=(seed>>>16)%700-100;v=transfer(v,from,to,request);expect(v.reduce((a,b)=>a+b,0)).toBe(1000);expect(v.every((n,j)=>Number.isInteger(n)&&n>=0&&n<=[1400,1600,1200][j])).toBe(true);}expect(transfer(v,0,1,NaN)).toEqual(v);expect(transfer(v,0,0,100)).toEqual(v);});
 it('cannot skip liquid destinations or conclude before returning',()=>{let s=ready();s.lastRoute='S06';s.checkpoints.liquidStep=0;s=reduceSave(s,{type:'liquid',step:3});expect(s.checkpoints.liquidStep).toBe(0);for(const step of [1,2])s=reduceSave(s,{type:'liquid',step});expect(canComplete(s,'S06')).toBe(false);s=reduceSave(s,{type:'liquid',step:3});expect(canComplete(s,'S06')).toBe(true);});
 it('counts distinct solid containers, keeps predictions ungraded',()=>{let s=ready();s.lastRoute='S05';s.checkpoints.solid=[];s.predictions.S05='change';for(const container of [0,0,0])s=reduceSave(s,{type:'solid',container});expect(s.checkpoints.solid).toEqual([0]);expect(canComplete(s,'S05')).toBe(false);for(const container of [1,2])s=reduceSave(s,{type:'solid',container});expect(canComplete(s,'S05')).toBe(true);});
 it('only compares opposite vent conditions on the same cup at the same depth',()=>{expect(comparableAir(null,airTrial(true))).toBe(false);expect(comparableAir(airTrial(false),airTrial(false))).toBe(false);expect(comparableAir(airTrial(false),{...airTrial(true),depth:79} as never)).toBe(false);expect(comparableAir(airTrial(false),airTrial(true))).toBe(true);expect(airTrial(false).waterInside).toBeGreaterThan(0);expect(airTrial(true).tissueWet).toBe(true);});
 it('fills a record the placed design lacks from the design and test screens, and nothing else there',()=>{
  for(const route of ['S09','S10'] as const){
   let s=ready();s.lastRoute=route;s.observations=s.observations.filter(o=>o.sampleId!=='wood_raw');s=material(s,'body','wood_raw');
   expect(designReady(s)).toBe(false);
   // 설계에 놓지 않은 재료나 그 부품에 필요 없는 시험은 여기서 기록하지 못한다(시험실에서 한다).
   expect(reduceSave(s,{type:'observe',experiment:'water_absorption',sampleId:'glass_clear',answer:resultFor('water_absorption','glass_clear')}).observations).toHaveLength(s.observations.length);
   expect(reduceSave(s,{type:'observe',experiment:'light_transmission',sampleId:'wood_raw',answer:resultFor('light_transmission','wood_raw')}).observations).toHaveLength(s.observations.length);
   expect(reduceSave(s,{type:'observe',experiment:'water_absorption',sampleId:'wood_raw',answer:resultFor('water_absorption','metal_plate')}).observations).toHaveLength(s.observations.length);
   for(const e of requiredLinks.body)s=reduceSave(s,{type:'observe',experiment:e,sampleId:'wood_raw',answer:resultFor(e,'wood_raw')});
   expect(designReady(s)).toBe(true);expect(s.design.parts.body.sampleId).toBe('wood_raw');
  }
 });
 it('does not accept incorrect observation answers or foreign sample evidence',()=>{let s=ready();s.lastRoute='S03';s.observations=[];s=reduceSave(s,{type:'observe',experiment:'light_transmission',sampleId:'wood_raw',answer:'빛이 통과해 뒤쪽 표시가 보였어'});expect(s.observations).toHaveLength(0);s=ready();s.design.parts.body.observationIds=[];s=reduceSave(s,{type:'link',part:'body',id:makeObservation('water_absorption','wood_raw','student').id,enabled:true});expect(s.design.parts.body.observationIds).toHaveLength(0);});
});
describe('design and revision integrity',()=>{
 it('rechecks experiment evidence when a saved completion flag is forged',()=>{
  const s=ready();s.coreComplete=true;s.reportedRevision=s.design.revision;
  s.testResults=[];s.lastPhase='certificate';
  expect(canAccess(s,'S10','certificate')).toBe(false);
  const restored=decodeSave(JSON.stringify(s));
  expect(restored.coreComplete).toBe(false);
  expect(restored.lastPhase).toBe('activity');
 });
 it.each(['metal_plate','plastic_clear','plastic_opaque','glass_clear'])('allows rigid water-resistant body %s',id=>{let s=material(ready(),'body',id);s=runAll(s);expect(currentPass(s)).toBe(true);});
 it.each(['glass_clear','plastic_clear'])('allows transparent window %s',id=>{let s=material(ready(),'window',id);s=runAll(s);expect(currentPass(s)).toBe(true);});
 it('allows relevant evidence for an unsuitable design, then failure, repair and success',()=>{let s=material(ready(),'body','wood_raw');expect(designReady(s)).toBe(true);expect(canComplete(s,'S09')).toBe(true);s=runAll(s);expect(currentPass(s)).toBe(false);expect(evaluateTest(s,'rain').pass).toBe(false);s=material(s,'body','plastic_opaque');expect(currentPass(s)).toBe(false);s=runAll(s);expect(currentPass(s)).toBe(true);});
 it('invalidates old results and rejects stale animation callbacks',()=>{let s=ready();const old=s.design.revision,id=s.design.attemptId;s=material(s,'window','glass_clear');expect(currentPass(s)).toBe(false);const n=reduceSave(s,{type:'test',testId:'light',revision:old,attemptId:id});expect(n.testResults).toEqual(s.testResults);expect(canFinalize(n)).toBe(false);});
 it('requires new E05 after design changes and preserves archived runs',()=>{let s=ready();s=reduceSave(s,{type:'report'});s=reduceSave(s,{type:'core'});const original=structuredClone(s.completionArchive[0]);s=reduceSave(s,{type:'newDesign'});s=material(s,'window','glass_clear');s.lastRoute='S10';s=runAll(s);expect(currentPass(s)).toBe(true);expect(canFinalize(s)).toBe(false);s=reduceSave(s,{type:'complete',screen:'S10'});expect(canFinalize(s)).toBe(true);expect(s.completionArchive[0]).toEqual(original);});
 it('archives a revised certificate separately after returning to the completed design',()=>{
  let s=reduceSave(reduceSave(ready(),{type:'report'}),{type:'core'});
  const previous=structuredClone(s.completionArchive[0]);
  s=reduceSave(s,{type:'navigate',route:'S09'});expect(s.lastRoute).toBe('S09');
  s=reduceSave(s,{type:'need',part:'window',enabled:true});expect(s.design.attemptId).toBe(previous.id);expect(s.coreComplete).toBe(true);
  s=material(s,'window','glass_clear');expect(s.design.attemptId).not.toBe(previous.id);expect(s.coreComplete).toBe(false);
  s=runAll(reduceSave(s,{type:'navigate',route:'S10'}));
  s=reduceSave(s,{type:'complete',screen:'S10'});expect(s.evidence).toHaveLength(5);
  s=reduceSave(s,{type:'navigate',route:'S10',phase:'report'});s=reduceSave(s,{type:'report'});
  s=reduceSave(s,{type:'navigate',route:'S10',phase:'core'});s=reduceSave(s,{type:'core'});s=reduceSave(s,{type:'core'});
  expect(s.completionArchive).toHaveLength(2);
  expect(s.completionArchive[0]).toEqual(previous);
  expect(s.completionArchive[1].design.parts.window.sampleId).toBe('glass_clear');
  expect(decodeSave(JSON.stringify(s)).completionArchive).toEqual(s.completionArchive);
 });
 it('rejects references to absent and demo observation records',()=>{let s=ready();s.design.parts.body.observationIds=[];const id=makeObservation('water_absorption','metal_plate','student').id;s.observations=s.observations.map(o=>o.id===id?{...o,origin:'demo'}:o);s=reduceSave(s,{type:'link',part:'body',id,enabled:true});s=reduceSave(s,{type:'link',part:'body',id:'not-found',enabled:true});expect(s.design.parts.body.observationIds).toEqual([]);});
});
describe('storage and isolated demo session',()=>{
 it('migrates previous MVP storage without inventing transfer completion and rejects forged transfer records',()=>{
  const old=ready();const {challengeResults,...legacy}=old;const migrated=decodeSave(JSON.stringify(legacy));expect(migrated.challengeResults).toEqual([]);expect(migrated.completedScreens).toEqual(old.completedScreens);
  const bad=ready();bad.challengeResults[0].answer=['wrong'];expect(()=>decodeSave(JSON.stringify(bad))).toThrow();
  expect(demoSave(freshSave().settings).challengeResults).toEqual([]);
 });
 it('round trips a full run with a whitelisted schema',()=>{let s=ready();s=reduceSave(s,{type:'report'});s=reduceSave(s,{type:'core'});const decoded=decodeSave(JSON.stringify({...s,unexpected:'excluded'}));expect(decoded).toEqual(s);expect('unexpected' in decoded).toBe(false);});
 it('preserves corrupt source before starting a recoverable fresh run',()=>{const store=new Memory();store.setItem(SAVE_KEY,'{bad');store.setItem('another-app','preserved');const result=loadSave(store);expect(result.blocked).toBe(false);expect(result.notice).toContain('손상');expect(store.getItem(`${SAVE_KEY}.recovery`)).toBe('{bad');expect(persist(store,result.save)).toBe(true);expect(store.getItem('another-app')).toBe('preserved');});
 it('clears both student history and its recovery copy on an explicit reset',()=>{
  const store=new Memory(),s={...freshSave(),name:'이전 연구원'};
  persist(store,s);store.setItem(RECOVERY_KEY,JSON.stringify(s));store.setItem('another-app','preserved');
  clearSave(store);
  expect(store.getItem(SAVE_KEY)).toBeNull();expect(store.getItem(RECOVERY_KEY)).toBeNull();expect(store.getItem('another-app')).toBe('preserved');
 });
 it('keeps autosave blocked and reports when research history could not be deleted',()=>{
  const student={...freshSave(),name:'이전 연구원'};
  const reset=sessionReducer({student,demo:null,notice:'',blocked:false},{type:'reset',storageFailed:true});
  expect(reset.student.name).toBe('');expect(reset.blocked).toBe(true);expect(reset.notice).toContain('지우지 못했어');
 });
 it('preserves future schemas and never silently overwrites them',()=>{const store=new Memory(),raw=JSON.stringify({...freshSave(),schemaVersion:99});store.setItem(SAVE_KEY,raw);const result=loadSave(store);expect(result.blocked).toBe(true);expect(store.getItem(SAVE_KEY)).toBe(raw);});
 it('rejects malformed references and out-of-bounds checkpoints',()=>{const s=ready();s.design.parts.body.observationIds=['absent'];expect(()=>decodeSave(JSON.stringify(s))).toThrow();const n=ready();n.checkpoints.liquidStep=900;expect(()=>decodeSave(JSON.stringify(n))).toThrow();});
 it('handles storage denial and quota failure without claiming a successful save',()=>{const store:StorageLike={getItem(){throw new Error('denied')},setItem(){throw new Error('quota')},removeItem(){}};expect(loadSave(store).blocked).toBe(true);expect(persist(store,freshSave())).toBe(false);});
 it('never persists demo-origin records',()=>{const store=new Memory();expect(persist(store,demoSave(freshSave().settings))).toBe(false);const s=ready();s.observations[0].origin='demo';expect(persist(store,s)).toBe(false);expect(store.getItem(SAVE_KEY)).toBeNull();});
 it('restores identical student learning state after all demo actions and reload',()=>{const initial=ready();initial.lastRoute='S05';let state={student:initial,demo:null as Save|null,notice:'',blocked:false};state=sessionReducer(state,{type:'demo',enabled:true});state=sessionReducer(state,{type:'navigate',route:'S10',phase:'certificate'});state=sessionReducer(state,{type:'material',part:'body',sampleId:'wood_raw'});state=sessionReducer(state,{type:'name',value:'시연용'});state=sessionReducer(state,{type:'demo',enabled:false});expect(state.student).toEqual(initial);const store=new Memory();persist(store,state.student);expect(loadSave(store).save).toEqual(initial);});
});

describe('prediction history and concurrent saves',()=>{
 it('preserves the first prediction independently of a revision',()=>{let s=freshSave();s=reduceSave(s,{type:'prediction',key:'S05',value:'change'});s=reduceSave(s,{type:'prediction',key:'S05',value:'same'});expect(s.initialPredictions.S05).toBe('change');expect(s.predictions.S05).toBe('same');expect(decodeSave(JSON.stringify(s)).initialPredictions.S05).toBe('change');});
 it('does not invent historical predictions while migrating older saves',()=>{const s=freshSave();s.predictions.S06='change';const old={...s} as Partial<Save>;delete old.initialPredictions;let migrated=decodeSave(JSON.stringify(old));migrated=reduceSave(migrated,{type:'prediction',key:'S06',value:'same'});expect(migrated.initialPredictions).toEqual({});});
 it('rejects malformed first predictions',()=>{expect(()=>decodeSave(JSON.stringify({...freshSave(),initialPredictions:{S05:'made-up'}}))).toThrow();});
 it('keeps newer storage intact and reports a conflict',()=>{const mem=new Memory(),s=freshSave();expect(persistIfUnchanged(mem,s,null)).toBe('saved');const base=mem.getItem(SAVE_KEY);const other={...s,name:'새 기록'};persist(mem,other);expect(persistIfUnchanged(mem,s,base)).toBe('conflict');expect(loadSave(mem).save.name).toBe('새 기록');});
 it('uses the record actually loaded as the conflict baseline during startup',()=>{
  const s=freshSave(),previous=JSON.stringify(s),next=JSON.stringify({...s,name:'다른 창에서 저장한 기록'});
  const mem=new Memory();mem.setItem(SAVE_KEY,previous);let firstRead=true;
  const storage:StorageLike={getItem(key){const snapshot=mem.getItem(key);if(key===SAVE_KEY&&firstRead){firstRead=false;mem.setItem(SAVE_KEY,next);}return snapshot;},setItem:(key,value)=>mem.setItem(key,value),removeItem:key=>mem.removeItem(key)};
  const loaded=loadSave(storage);
  expect(loaded.save.name).toBe('');
  expect(loaded.expectedRaw).toBe(previous);
  expect(persistIfUnchanged(storage,loaded.save,loaded.expectedRaw)).toBe('conflict');
  expect(mem.getItem(SAVE_KEY)).toBe(next);
 });
 it('blocks persistence after the other tab resets the slot',()=>{const mem=new Memory(),s=freshSave();persist(mem,s);const base=mem.getItem(SAVE_KEY);mem.removeItem(SAVE_KEY);expect(persistIfUnchanged(mem,s,base)).toBe('conflict');expect(mem.getItem(SAVE_KEY)).toBeNull();});
 it('keeps demo and student data intact on conflict',()=>{const student=freshSave(),demo=demoSave(student.settings);const state=sessionReducer({student,demo,blocked:false,notice:''},{type:'saveConflict'});expect(state.blocked).toBe(true);expect(state.student).toBe(student);expect(state.demo).toBe(demo);});
});

describe('sound settings carried over from older saves',()=>{
 const older=(settings:Record<string,unknown>)=>{const s=freshSave() as unknown as {settings:Record<string,unknown>};s.settings=settings;return JSON.stringify(s);};
 it('a new student starts with music, effects at 100 % and voices on',()=>{expect(freshSave().settings).toEqual({muted:false,bgm:.18,sfx:.4,voice:true,reducedMotion:false});});
 it('voices take the effect switch of a save from before the voice switch, and the effect level stays',()=>{
  expect(decodeSave(older({muted:false,bgm:.18,sfx:0,reducedMotion:false})).settings).toEqual({muted:false,bgm:.18,sfx:0,voice:false,reducedMotion:false});
  expect(decodeSave(older({muted:false,bgm:.18,sfx:.4,reducedMotion:false})).settings).toEqual({muted:false,bgm:.18,sfx:.4,voice:true,reducedMotion:false});
  expect(decodeSave(older({muted:true,bgm:0,sfx:.4,reducedMotion:true})).settings).toEqual({muted:true,bgm:0,sfx:.4,voice:true,reducedMotion:true});
 });
 it('a saved voice switch is kept as it is, apart from the effects',()=>{
  expect(decodeSave(older({muted:false,bgm:.18,sfx:0,voice:true,reducedMotion:false})).settings.voice).toBe(true);
  expect(decodeSave(older({muted:false,bgm:.18,sfx:.4,voice:false,reducedMotion:false})).settings.voice).toBe(false);
  expect(()=>decodeSave(older({muted:false,bgm:.18,sfx:.4,voice:'yes',reducedMotion:false}))).toThrow();
 });
});
