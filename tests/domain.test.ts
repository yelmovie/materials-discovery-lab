import {describe,it,expect} from 'vitest';
import {freshSave,demoSave,reduceSave,canAccess,canComplete,canFinalize,cannonDone,cannonJobs,shotOutcome,shotSwap,jobAims,resultFor,transfer,airTrial,comparableAir,type Save} from '../src/domain/model';
import {clearSave,decodeSave,loadSave,persist,persistIfUnchanged,RECOVERY_KEY,SAVE_KEY,type StorageLike} from '../src/services/storage';
import {challenges,challengesFor} from '../src/domain/challenges';
import {sessionReducer} from '../src/state/GameContext';

function ready():Save{const s=demoSave(freshSave().settings);s.origin='student';s.observations=s.observations.map(o=>({...o,origin:'student'}));s.evidence=s.evidence.map(e=>({...e,origin:'student'}));s.lastRoute='S10';s.challengeResults=challenges.map(c=>({id:c.id,answer:[...c.answer]}));return s;}
// 공기 물대포(2026-12-11): 아직 조립하지 않은 S09 상태.
function unbuilt():Save{const s=ready();s.lastRoute='S09';s.completedScreens=s.completedScreens.filter(id=>id!=='S09'&&id!=='S10');s.evidence=s.evidence.filter(e=>e.id!=='E05');s.checkpoints.cannonStep=0;s.checkpoints.cannonJobs=[];return s;}
class Memory implements StorageLike {data=new Map<string,string>();getItem(k:string){return this.data.get(k)??null;}setItem(k:string,v:string){this.data.set(k,v);}removeItem(k:string){this.data.delete(k);}}
describe('progress and evidence',()=>{
 it('requires two validated transfer tasks and rejects guessing, skipping and wrong-route answers',()=>{
  let s=reduceSave(freshSave(),{type:'navigate',route:'S01'});const [first,second]=challengesFor('S01');
  s=reduceSave(s,{type:'challenge',id:first.id,answer:first.answer});expect(s.challengeResults).toEqual([]);
  for(const part of ['canopy','frame','handle'] as const)s=reduceSave(s,{type:'inspect',part});s=reduceSave(s,{type:'prediction',key:'umbrellaConclusion',value:'many'});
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
 it('requires all inspected parts before completion and matching own evidence',()=>{let s=reduceSave(freshSave(),{type:'navigate',route:'S01'});s=reduceSave(s,{type:'complete',screen:'S01'});expect(s.completedScreens).toEqual([]);for(const part of ['canopy','frame','handle'] as const)s=reduceSave(s,{type:'inspect',part});s=reduceSave(s,{type:'challenge',id:challengesFor('S01')[0].id,answer:challengesFor('S01')[0].answer});expect(s.challengeResults).toEqual([]);s=reduceSave(s,{type:'prediction',key:'umbrellaConclusion',value:'one'});expect(canComplete(s,'S01')).toBe(false);s=reduceSave(s,{type:'prediction',key:'umbrellaConclusion',value:'many'});expect(canComplete(s,'S01')).toBe(false);for(const c of challengesFor('S01'))s=reduceSave(s,{type:'challenge',id:c.id,answer:c.answer});expect(canComplete(s,'S01')).toBe(true);s=reduceSave(s,{type:'complete',screen:'S01'});s=reduceSave(s,{type:'navigate',route:'S02'});s=reduceSave(s,{type:'match',part:'canopy',material:'천',evidence:'frame'});expect(s.checkpoints.matched).toEqual([]);s=reduceSave(s,{type:'match',part:'canopy',material:'플라스틱',evidence:'canopy'});expect(s.checkpoints.matched).toEqual([]);});
 it('does not duplicate chapter rewards or erase previous records',()=>{let s=ready();s=reduceSave(s,{type:'complete',screen:'S10'});s=reduceSave(s,{type:'complete',screen:'S10'});expect(s.evidence).toHaveLength(5);const archive=reduceSave(reduceSave(s,{type:'report'}),{type:'core'});const again=reduceSave(reduceSave(archive,{type:'report'}),{type:'core'});expect(again.evidence).toHaveLength(5);expect(again.completedScreens).toHaveLength(10);expect(again.completionArchive).toHaveLength(1);expect(cannonDone(again)).toBe(true);});
});
describe('controlled experiments',()=>{
 it('conserves every unit over varied rates, capacities, and partial transfers',()=>{let v=[1000,0,0];let seed=41;for(let i=0;i<10000;i++){seed=(seed*1664525+1013904223)>>>0;const from=seed%3,to=(seed>>>8)%3,request=(seed>>>16)%700-100;v=transfer(v,from,to,request);expect(v.reduce((a,b)=>a+b,0)).toBe(1000);expect(v.every((n,j)=>Number.isInteger(n)&&n>=0&&n<=[1400,1600,1200][j])).toBe(true);}expect(transfer(v,0,1,NaN)).toEqual(v);expect(transfer(v,0,0,100)).toEqual(v);});
 it('cannot skip liquid destinations or conclude before returning',()=>{let s=ready();s.lastRoute='S06';s.checkpoints.liquidStep=0;s=reduceSave(s,{type:'liquid',step:3});expect(s.checkpoints.liquidStep).toBe(0);for(const step of [1,2])s=reduceSave(s,{type:'liquid',step});expect(canComplete(s,'S06')).toBe(false);s=reduceSave(s,{type:'liquid',step:3});expect(canComplete(s,'S06')).toBe(true);});
 it('counts distinct solid containers, keeps predictions ungraded',()=>{let s=ready();s.lastRoute='S05';s.checkpoints.solid=[];s.predictions.S05='change';for(const container of [0,0,0])s=reduceSave(s,{type:'solid',container});expect(s.checkpoints.solid).toEqual([0]);expect(canComplete(s,'S05')).toBe(false);for(const container of [1,2])s=reduceSave(s,{type:'solid',container});expect(canComplete(s,'S05')).toBe(true);});
 it('only compares opposite vent conditions on the same cup at the same depth',()=>{expect(comparableAir(null,airTrial(true))).toBe(false);expect(comparableAir(airTrial(false),airTrial(false))).toBe(false);expect(comparableAir(airTrial(false),{...airTrial(true),depth:79} as never)).toBe(false);expect(comparableAir(airTrial(false),airTrial(true))).toBe(true);expect(airTrial(false).waterInside).toBeGreaterThan(0);expect(airTrial(true).tissueWet).toBe(true);});
 it('records no sample observations on the water cannon screens (the sample lab is S03)',()=>{
  for(const route of ['S09','S10'] as const){const s=ready();s.lastRoute=route;s.observations=s.observations.filter(o=>o.sampleId!=='wood_raw');
   expect(reduceSave(s,{type:'observe',experiment:'water_absorption',sampleId:'wood_raw',answer:resultFor('water_absorption','wood_raw')}).observations).toHaveLength(s.observations.length);}
 });
 it('does not accept incorrect observation answers or foreign sample evidence',()=>{let s=ready();s.lastRoute='S03';s.observations=[];s=reduceSave(s,{type:'observe',experiment:'light_transmission',sampleId:'wood_raw',answer:'빛이 통과해 뒤쪽 표시가 보였어'});expect(s.observations).toHaveLength(0);});
});
describe('air water cannon',()=>{
 it('rechecks the cannon jobs when a saved completion flag is forged',()=>{
  const s=ready();s.coreComplete=true;s.reportedRevision=s.design.revision;
  s.checkpoints.cannonJobs=[];s.lastPhase='certificate';
  expect(canAccess(s,'S10','certificate')).toBe(false);
  const restored=decodeSave(JSON.stringify(s));
  expect(restored.coreComplete).toBe(false);
  expect(restored.lastPhase).toBe('activity');
 });
 it('builds container, cap and fire only in order and only on S09',()=>{
  let s=unbuilt();expect(canComplete(s,'S09')).toBe(false);
  s=reduceSave(s,{type:'cannon',step:'fire'});s=reduceSave(s,{type:'cannon',step:'cap'});expect(s.checkpoints.cannonStep).toBe(0);
  s=reduceSave(s,{type:'cannon',step:'container'});s=reduceSave(s,{type:'cannon',step:'container'});expect(s.checkpoints.cannonStep).toBe(1);
  expect(reduceSave({...s,lastRoute:'S10'},{type:'cannon',step:'cap'}).checkpoints.cannonStep).toBe(1);
  for(const step of ['cap','fire'] as const)s=reduceSave(s,{type:'cannon',step});
  expect(s.checkpoints.cannonStep).toBe(3);expect(canComplete(s,'S09')).toBe(true);
  expect(reduceSave(s,{type:'cannon',step:'fire'}).checkpoints.cannonStep).toBe(3);
 });
 it.each([
  ['water','low',1,'plant'],['water','low',3,'plant'],['air','mid',2,'lens'],['water','high',3,'window'],
  ['water','high',2,null],['water','high',1,null],['water','mid',1,null],['air','low',3,null],['air','high',3,null],
 ] as const)('judges %s aimed %s with %i pumps',(mode,aim,pumps,job)=>{expect(shotOutcome(mode,aim,pumps).job).toBe(job);});
 it('needs one to three whole pumps',()=>{for(const pumps of [0,4,1.5,NaN])expect(shotOutcome('water','low',pumps).job).toBeNull();});
 it('records each job once, only on S10 after the cannon is built, and then completes S10',()=>{
  let s=unbuilt();s.lastRoute='S10';s=reduceSave(s,{type:'cannonShot',mode:'water',aim:'low',pumps:1});expect(s.checkpoints.cannonJobs).toEqual([]);
  s.checkpoints.cannonStep=3;s.lastRoute='S09';expect(reduceSave(s,{type:'cannonShot',mode:'water',aim:'low',pumps:1}).checkpoints.cannonJobs).toEqual([]);
  s.lastRoute='S10';s.completedScreens.push('S09');
  s=reduceSave(s,{type:'cannonShot',mode:'water',aim:'mid',pumps:1});expect(s.checkpoints.cannonJobs).toEqual([]);
  s=reduceSave(s,{type:'cannonShot',mode:'fire' as never,aim:'low',pumps:1});expect(s.checkpoints.cannonJobs).toEqual([]);
  for(const [mode,aim,pumps] of [['water','low',1],['water','low',2],['air','mid',1],['water','high',3]] as const)s=reduceSave(s,{type:'cannonShot',mode,aim,pumps});
  expect([...s.checkpoints.cannonJobs].sort()).toEqual([...cannonJobs].sort());expect(cannonDone(s)).toBe(true);expect(canComplete(s,'S10')).toBe(true);
 });
 // 2026-12-12: 폴드에서 세 곳을 다 쏜 것 같은데 넘어가지 않는다는 제보. 순서와 중간 실패가 어떻든 세 곳을 고치면 끝난다.
 it.each([['plant','lens','window'],['plant','window','lens'],['lens','plant','window'],['lens','window','plant'],['window','plant','lens'],['window','lens','plant']] as const)('finishes S10 in the order %s → %s → %s with misses in between',(...order)=>{
  let s=unbuilt();s.checkpoints.cannonStep=3;s.lastRoute='S10';s.completedScreens.push('S09');
  const good={plant:['water',1],lens:['air',1],window:['water',3]} as const;
  for(const [i,job] of order.entries()){
   // 그 자리를 먼저 틀리게 쏜다: 렌즈에 물, 화분·창문에 공기, 창문에 모자란 공기.
   for(const [mode,pumps] of [[job==='lens'?'water':'air',2],['water',job==='window'?2:0]] as const)s=reduceSave(s,{type:'cannonShot',mode,aim:jobAims[job],pumps});
   expect(s.checkpoints.cannonJobs).toHaveLength(i);expect(canComplete(s,'S10')).toBe(false);
   s=reduceSave(s,{type:'cannonShot',mode:good[job][0],aim:jobAims[job],pumps:good[job][1]});expect(s.checkpoints.cannonJobs).toContain(job);
  }
  expect(cannonDone(s)).toBe(true);expect(canComplete(s,'S10')).toBe(true);
 });
 it('tells which bottle filling to switch to after a miss, or none when only the air was short',()=>{
  expect(shotSwap('water','mid')).toBe('air');expect(shotSwap('air','low')).toBe('water');expect(shotSwap('air','high')).toBe('water');
  expect(shotSwap('water','high')).toBeNull();expect(shotSwap('water','low')).toBeNull();expect(shotSwap('air','mid')).toBeNull();
  // 바꾸라고 한 대로 바꿔 다시 쏘면 그 자리가 고쳐진다.
  for(const aim of ['low','mid','high'] as const)for(const mode of ['water','air'] as const){const to=shotSwap(mode,aim);if(to)expect(shotOutcome(to,aim,3).job).not.toBeNull();}
 });
 it('needs E05 from this run before the report, and keeps one archive when the cannon is used again',()=>{
  let s=ready();s.evidence=s.evidence.filter(e=>e.id!=='E05');expect(canFinalize(s)).toBe(false);
  s=reduceSave(s,{type:'complete',screen:'S10'});expect(canFinalize(s)).toBe(true);
  s=reduceSave(reduceSave(s,{type:'report'}),{type:'core'});expect(s.completionArchive).toHaveLength(1);
  s=reduceSave(reduceSave(s,{type:'navigate',route:'S10'}),{type:'cannonShot',mode:'water',aim:'high',pumps:3});
  expect(s.coreComplete).toBe(true);expect(s.completionArchive).toHaveLength(1);expect(decodeSave(JSON.stringify(s)).completionArchive).toEqual(s.completionArchive);
 });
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
 it('rejects malformed references and out-of-bounds checkpoints',()=>{const s=ready();s.design.parts.body.observationIds=['absent'];expect(()=>decodeSave(JSON.stringify(s))).toThrow();const n=ready();n.checkpoints.liquidStep=900;expect(()=>decodeSave(JSON.stringify(n))).toThrow();
  for(const bad of [{cannonStep:4,cannonJobs:[]},{cannonStep:2,cannonJobs:['plant']},{cannonStep:3,cannonJobs:['plant','plant']},{cannonStep:3,cannonJobs:['door']}]){const c=ready();Object.assign(c.checkpoints,bad);expect(()=>decodeSave(JSON.stringify(c))).toThrow();}});
 it('reads saves from before the water cannon from the screens they finished',()=>{
  const done=ready() as any;delete done.checkpoints.cannonStep;delete done.checkpoints.cannonJobs;const d=decodeSave(JSON.stringify(done));expect(d.checkpoints.cannonStep).toBe(3);expect([...d.checkpoints.cannonJobs].sort()).toEqual([...cannonJobs].sort());
  const mid=unbuilt() as any;mid.completedScreens.push('S09');delete mid.checkpoints.cannonStep;delete mid.checkpoints.cannonJobs;const m=decodeSave(JSON.stringify(mid));expect(m.checkpoints.cannonStep).toBe(3);expect(m.checkpoints.cannonJobs).toEqual([]);
  const early=unbuilt() as any;delete early.checkpoints.cannonStep;delete early.checkpoints.cannonJobs;expect(decodeSave(JSON.stringify(early)).checkpoints.cannonStep).toBe(0);
 });
 it('handles storage denial and quota failure without claiming a successful save',()=>{const store:StorageLike={getItem(){throw new Error('denied')},setItem(){throw new Error('quota')},removeItem(){}};expect(loadSave(store).blocked).toBe(true);expect(persist(store,freshSave())).toBe(false);});
 it('never persists demo-origin records',()=>{const store=new Memory();expect(persist(store,demoSave(freshSave().settings))).toBe(false);const s=ready();s.observations[0].origin='demo';expect(persist(store,s)).toBe(false);expect(store.getItem(SAVE_KEY)).toBeNull();});
 it('restores identical student learning state after all demo actions and reload',()=>{const initial=ready();initial.lastRoute='S05';let state={student:initial,demo:null as Save|null,notice:'',blocked:false};state=sessionReducer(state,{type:'demo',enabled:true});state=sessionReducer(state,{type:'navigate',route:'S10',phase:'certificate'});state=sessionReducer(state,{type:'cannonShot',mode:'water',aim:'low',pumps:1});state=sessionReducer(state,{type:'name',value:'시연용'});state=sessionReducer(state,{type:'demo',enabled:false});expect(state.student).toEqual(initial);const store=new Memory();persist(store,state.student);expect(loadSave(store).save).toEqual(initial);});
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
