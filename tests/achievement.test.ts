// 2026-12-01 120점 고도화: 성취 기록(시도·도움 단계 저장, 성취기준별 단계 계산, 기존 저장 호환).
import {describe,expect,it} from 'vitest';
import {challenges,challengesFor,helpFor} from '../src/domain/challenges';
import {prePredictions,preKey} from '../src/domain/prePredictions';
import {achievementLevels,cleanAchievement} from '../src/domain/achievement';
import {demoSave,freshSave,reduceSave,type Save} from '../src/domain/model';
import {decodeSave} from '../src/services/storage';

function student():Save{const s=demoSave(freshSave().settings);s.origin='student';s.observations=s.observations.map(o=>({...o,origin:'student'}));s.evidence=s.evidence.map(e=>({...e,origin:'student'}));s.lastPhase='activity';return s;}
const solveAll=(s:Save,misses:(id:string)=>number)=>{for(const c of challenges){s.lastRoute=c.screen;s=reduceSave(s,{type:'challenge',id:c.id,answer:c.answer,misses:misses(c.id)});}return s;};

describe('achievement record',()=>{
 it('writes tries and the help step once, when a request is first solved, and keeps it through a reload',()=>{
  let s=student();s.challengeResults=[];s.achievement={};
  const [a]=challengesFor('S01');s.lastRoute='S01';
  s=reduceSave(s,{type:'challenge',id:a.id,answer:a.answer,misses:4});
  expect(s.achievement[a.id]).toEqual({tries:5,hints:3});
  s=reduceSave(s,{type:'challenge',id:a.id,answer:a.answer,misses:0});
  expect(s.achievement[a.id]).toEqual({tries:5,hints:3});
  expect(decodeSave(JSON.stringify(s)).achievement[a.id]).toEqual({tries:5,hints:3});
 });
 it('levels: solo without the third help, helped with it, trying while a stage is open',()=>{
  let s=student();s.challengeResults=[];s.achievement={};
  s=solveAll(s,id=>id==='S05-a'?3:id==='S01-a'?2:0);
  const [m,st,d]=achievementLevels(s);
  expect(m.level).toBe('solo');expect(st.level).toBe('helped');expect(d.level).toBe('solo');
  expect(achievementLevels({...s,completedScreens:s.completedScreens.filter(x=>x!=='S10')})[2].level).toBe('trying');
 });
 it('an older save without records opens unchanged and shows finished work only as done',()=>{
  const s=student();const old=JSON.parse(JSON.stringify(s));delete old.achievement;
  const back=decodeSave(JSON.stringify(old));
  expect(back.achievement).toEqual({});expect(back.completedScreens).toEqual(s.completedScreens);
  expect(achievementLevels(back).map(r=>r.level)).toEqual(['done','done','done']);
  expect(achievementLevels(freshSave()).map(r=>r.level)).toEqual(['trying','trying','trying']);
 });
 it('drops broken or unknown entries and entries for unsolved requests',()=>{
  expect(cleanAchievement({'S01-a':{tries:0,hints:0},'S01-c':{tries:2,hints:9},'X':{tries:1,hints:0},'S02-a':{tries:2,hints:1,extra:1}},['S02-a'])).toEqual({'S02-a':{tries:2,hints:1}});
  expect(cleanAchievement('nope')).toEqual({});
  expect(cleanAchievement({'S01-a':{tries:1,hints:0}},[])).toEqual({});
 });
});

describe('replay bonus round',()=>{
 it('only lowers the help record of a solved request and gives nothing else again',()=>{
  let s=student();s.challengeResults=[];s.achievement={};
  const [a,b]=challengesFor('S02');s.lastRoute='S02';
  s=reduceSave(s,{type:'challenge',id:a.id,answer:a.answer,misses:3});
  const results=JSON.stringify(s.challengeResults),done=[...s.completedScreens];
  s=reduceSave(s,{type:'replay',id:a.id,misses:1});expect(s.achievement[a.id]).toEqual({tries:4,hints:1});
  s=reduceSave(s,{type:'replay',id:a.id,misses:3});expect(s.achievement[a.id]).toEqual({tries:4,hints:1});
  s=reduceSave(s,{type:'replay',id:b.id,misses:0});expect(s.achievement[b.id]).toBeUndefined();
  expect(JSON.stringify(s.challengeResults)).toBe(results);expect(s.completedScreens).toEqual(done);
 });
});

describe('L3 wrong picks each get their own first help, never the answer',()=>{
 it('choice: every wrong option has its own line, different from the others and without the answer label',()=>{
  for(const c of challenges.filter(c=>c.mode==='choice')){
   const right=c.options.filter(o=>c.answer.includes(o.id)).map(o=>o.label);
   const lines=c.options.filter(o=>!c.answer.includes(o.id)).map(o=>helpFor(c,1,[o.id],[o.id]).text);
   expect(new Set(lines).size,c.id).toBe(lines.length);
   // 2026-12-11 T2: the reason for that pick comes alone; the general hint stays behind the 힌트 button.
   for(const l of lines){expect(l,c.id).not.toBe('');expect(l,c.id).not.toContain(c.hint);for(const r of right)expect(l,c.id).not.toContain(r);}
  }
 });
 it('cards: the first misplaced card is named; with no pick the old hint stays',()=>{
  const c=challenges.find(c=>c.mode==='classify')!,o=c.options[0],wrongGroup=c.groups!.find(g=>!c.answer.includes(`${o.id}:${g.id}`))!;
  expect(helpFor(c,1,[],[`${o.id}:${wrongGroup.id}`]).text).toContain(`‘${o.label}’`);
  expect(helpFor(c,1).text).toBe(c.hint);
  const q=challenges.find(c=>c.mode==='sequence')!;expect(helpFor(q,1,[],[...q.answer].reverse()).text).toContain('차례');
 });
});

describe('L1 a guess before the lab',()=>{
 it('any listed option is kept under its own key and changes nothing else',()=>{
  let s=freshSave();s.lastRoute='S01';
  for(const [screen,q] of Object.entries(prePredictions)){const before=JSON.stringify({...s,predictions:{}});s=reduceSave(s,{type:'prediction',key:preKey(screen as never),value:q!.options[0][0]});expect(s.predictions[preKey(screen as never)]).toBe(q!.options[0][0]);expect(JSON.stringify({...s,predictions:{}})).toBe(before);}
  const t=reduceSave(s,{type:'prediction',key:'preS02',value:'nope'});expect(t.predictions.preS02).toBe(s.predictions.preS02);
  expect(decodeSave(JSON.stringify(s)).predictions.preS02).toBe(s.predictions.preS02);
 });
 it('every stage but the first has a guess before its lab (S01 opens straight on the lab; S05·S06·S07 keep their own)',()=>{
  expect(prePredictions.S01).toBeUndefined();
  const own=['S01','S05','S06','S07'];for(let i=1;i<=10;i++){const id=`S${String(i).padStart(2,'0')}`;expect(own.includes(id)||!!prePredictions[id as never],id).toBe(true);}
 });
});
