// 2026-12-22 공방별 다시 실험: 저장하지 않는 연습 사본에서만 다시 하고, 학생 기록·인증서는 그대로 둔다.
import {describe,it,expect} from 'vitest';
import {freshSave,demoSave,practiceSave,canPractice,canAccess,canCompleteInvestigation,screens,type Save,type Screen} from '../src/domain/model';
import {challenges} from '../src/domain/challenges';
import {makerOrders} from '../src/domain/maker';
import {sessionReducer} from '../src/state/GameContext';
import {decodeSave} from '../src/services/storage';

// 다섯 공방을 모두 끝내고 인증서까지 받은 학생.
function finished():Save{
 const s=demoSave(freshSave().settings);s.origin='student';s.name='연구원';
 s.observations=s.observations.map(o=>({...o,origin:'student'}));s.evidence=s.evidence.map(e=>({...e,origin:'student'}));
 s.challengeResults=challenges.map(c=>({id:c.id,answer:[...c.answer]}));
 s.deliveries=Object.fromEntries(makerOrders.map(o=>[o.screen,{parts:Object.fromEntries(o.slots.map(x=>[x.id,x.accept[0]])),attempts:2}]));
 s.coreComplete=true;s.completionArchive=[{id:s.design.attemptId,name:'연구원',date:'2026-12-01T00:00:00.000Z',design:structuredClone(s.design),evidence:structuredClone(s.evidence),tests:[]}];
 return s;
}
const session=(student:Save)=>({student,demo:null as Save|null,practice:null as Save|null,blocked:false,notice:''});
const ids=(stage:number)=>screens.filter(x=>x.stage===stage+1).map(x=>x.id as Screen);

describe('practice copy of one workshop',()=>{
 it('uses a fixture that is a valid student save',()=>{const s=finished();expect(decodeSave(JSON.stringify(s))).toEqual(s);});
 for(const stage of [0,1,2,3,4])it(`resets only workshop ${stage+1} and leaves the record untouched`,()=>{
  const s=finished(),before=structuredClone(s),p=practiceSave(s,stage),[first,second]=ids(stage);
  expect(s).toEqual(before);
  expect(p.completedScreens).toEqual(before.completedScreens.filter(id=>id!==first&&id!==second));
  expect(canAccess(p,first)).toBe(true);
  expect(canCompleteInvestigation(p,first)).toBe(false);expect(canCompleteInvestigation(p,second)).toBe(false);
  expect(p.deliveries[first]).toBeUndefined();expect(p.deliveries[second]).toBeUndefined();
  expect(p.challengeResults).toEqual(before.challengeResults.filter(r=>!r.id.startsWith(first+'-')&&!r.id.startsWith(second+'-')));expect(p.challengeResults.length).toBeLessThan(before.challengeResults.length);
  expect(p.evidence).toEqual(before.evidence);expect(p.coreComplete).toBe(true);expect(p.completionArchive).toEqual(before.completionArchive);
  for(const other of [0,1,2,3,4].filter(x=>x!==stage))for(const id of ids(other))expect(canCompleteInvestigation(p,id),id).toBe(true);
 });
 it('is offered only for a workshop whose two activities are finished',()=>{
  const s=finished();expect(canPractice(s,2)).toBe(true);expect(canPractice(s,5)).toBe(false);expect(canPractice(s,-1)).toBe(false);
  s.completedScreens=s.completedScreens.filter(id=>id!=='S06');expect(canPractice(s,2)).toBe(false);expect(canPractice(freshSave(),0)).toBe(false);
 });
});

describe('practice session',()=>{
 it('redoes a workshop without changing the student record or certificate',()=>{
  const student=finished();student.lastRoute='world';const before=structuredClone(student);
  let state=sessionReducer(session(student),{type:'practice',stage:1});
  state=sessionReducer(state,{type:'navigate',route:'S03'});
  expect(state.practice?.lastRoute).toBe('S03');expect(state.practice?.observations).toEqual([]);
  state=sessionReducer(state,{type:'observe',experiment:'light_transmission',sampleId:'glass_clear',answer:'빛이 통과해 뒤쪽 표시가 보였어'});
  expect(state.practice?.observations).toHaveLength(1);
  // 연습 중에는 학생 기록 객체가 그대로라서 자동 저장도 일어나지 않는다.
  expect(state.student).toBe(student);expect(student).toEqual(before);
  state=sessionReducer(state,{type:'navigate',route:'world'});
  expect(state.practice).toBeNull();expect(state.student).toEqual(before);
  expect(state.student.completionArchive).toEqual(before.completionArchive);expect(state.student.evidence).toHaveLength(5);
 });
 it('ignores a practice request for an unfinished workshop and during the teacher demo',()=>{
  const fresh=freshSave();expect(sessionReducer(session(fresh),{type:'practice',stage:0}).practice).toBeNull();
  const demo=sessionReducer(session(finished()),{type:'demo',enabled:true});expect(sessionReducer(demo,{type:'practice',stage:0}).practice).toBeNull();
 });
 it('moves a redo inside a finished activity into practice instead of erasing its answers',()=>{
  for(const action of [{type:'repeatLiquid'},{type:'repeatSand'},{type:'prediction',key:'liquidConclusion',value:'change'}] as const){
   const student=finished();student.lastRoute='S06';
   const state=sessionReducer(session(student),action);
   expect(state.student).toBe(student);expect(student.predictions.liquidConclusion).toBe('same');expect(student.predictions.sandConclusion).toBe('solid');
   expect(state.practice).not.toBeNull();expect(state.practice).not.toEqual(student);
  }
 });
 it('still records a redo in an activity that is not finished yet',()=>{
  const student=finished();student.lastRoute='S06';student.completedScreens=student.completedScreens.filter(id=>id==='S01'||id==='S02'||id==='S03'||id==='S04'||id==='S05');
  const state=sessionReducer(session(student),{type:'repeatLiquid'});
  expect(state.practice).toBeNull();expect(state.student.checkpoints.liquidStep).toBe(0);
 });
 it('ends practice when moving on to an activity that is not finished, so new work is recorded',()=>{
  const student=finished();student.lastRoute='S05';student.completedScreens=student.completedScreens.filter(id=>id<'S06');
  let state=sessionReducer(session(student),{type:'prediction',key:'solidConclusion',value:'change'});
  expect(state.practice).not.toBeNull();expect(state.student.predictions.solidConclusion).toBe('same');
  state=sessionReducer(state,{type:'navigate',route:'S06'});
  expect(state.practice).toBeNull();expect(state.student.lastRoute).toBe('S06');
  state=sessionReducer(state,{type:'repeatLiquid'});
  expect(state.practice).toBeNull();expect(state.student.checkpoints.liquidStep).toBe(0);
 });
 it('stays in practice between the two finished activities of the workshop',()=>{
  let state=sessionReducer(session(finished()),{type:'practice',stage:1});
  state=sessionReducer(state,{type:'navigate',route:'S04'});
  expect(state.practice).not.toBeNull();expect(state.student.lastRoute).not.toBe('S04');
 });
 it('keeps a sound setting changed during practice and ends practice on reset or demo',()=>{
  let state=sessionReducer(session(finished()),{type:'practice',stage:0});
  state=sessionReducer(state,{type:'settings',value:{muted:true}});
  expect(state.student.settings.muted).toBe(true);expect(state.practice?.settings.muted).toBe(true);
  expect(sessionReducer(state,{type:'demo',enabled:true}).practice).toBeNull();
  expect(sessionReducer(state,{type:'reset'}).practice).toBeNull();
 });
});
