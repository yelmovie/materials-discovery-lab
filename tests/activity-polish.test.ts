// 2026-12-01 세부 활동 고도화: 틀렸을 때의 단계별 도움. (설계에 모자란 기록 찾기는 2026-12-11 공기 물대포로 바꾸며 뺐다.)
import {describe,expect,it} from 'vitest';
import {challenges,correctChallenge,helpFor} from '../src/domain/challenges';

describe('help after a wrong answer',()=>{
 it('every question has a first hint and a different second clue, and neither is the answer text',()=>{
  for(const c of challenges){
   expect(c.hint2.length,c.id).toBeGreaterThan(10);expect(c.hint2,c.id).not.toBe(c.hint);
   if(c.mode==='choice'){const answer=c.options.find(o=>o.id===c.answer[0])!.label;expect(c.hint,c.id).not.toContain(answer);expect(c.hint2,c.id).not.toContain(answer);}
  }
 });
 it('grows by miss: where to look, a clue to compare, then half solved together',()=>{
  for(const c of challenges){
   expect(helpFor(c,1)).toEqual({text:c.hint,struck:[],given:[]});
   expect(helpFor(c,2)).toEqual({text:c.hint2,struck:[],given:[]});
   const third=helpFor(c,3),later=helpFor(c,7);expect(later,c.id).toEqual(third);
   expect(third.text,c.id).toMatch(/^함께 풀어 봐요/);
   if(c.mode==='choice'){
    // Wrong choices are crossed out, never the answer, and at least half of them.
    expect(third.struck.some(id=>c.answer.includes(id)),c.id).toBe(false);
    expect(third.struck.length,c.id).toBe(Math.ceil((c.options.length-1)/2));expect(third.given).toEqual([]);
   }else{
    // What is given is part of the answer but never all of it: the learner still finishes it.
    expect(third.given.length,c.id).toBeGreaterThan(0);expect(third.given.length,c.id).toBeLessThan(c.answer.length);
    expect(third.given.every(x=>c.answer.includes(x)),c.id).toBe(true);expect(correctChallenge(c,third.given),c.id).toBe(false);
   }
  }
 });
 it('crosses out the choices already tried first',()=>{
  const c=challenges.find(x=>x.id==='S06-a')!;
  expect(helpFor(c,3,['wide']).struck).toEqual(['wide']);expect(helpFor(c,3,['high']).struck).toEqual(['high']);
 });
});

