// 2026-12-01 세부 활동 고도화: 틀렸을 때의 단계별 도움. (설계에 모자란 기록 찾기는 2026-12-11 공기 물대포로 바꾸며 뺐다.)
import {describe,expect,it} from 'vitest';
import {challenges,helpFor,shuffled} from '../src/domain/challenges';

describe('help after a wrong answer',()=>{
 it('every question has a first hint and a different second clue, and neither is the answer text',()=>{
  for(const c of challenges){
   expect(c.hint2.length,c.id).toBeGreaterThan(10);expect(c.hint2,c.id).not.toBe(c.hint);
   if(c.mode==='choice'){const answer=c.options.find(o=>o.id===c.answer[0])!.label;expect(c.hint,c.id).not.toContain(answer);expect(c.hint2,c.id).not.toContain(answer);}
  }
 });
 it('grows by miss: where to look, a clue to compare, then only what was tried is crossed out',()=>{
  for(const c of challenges){
   expect(helpFor(c,1)).toEqual({text:c.hint,struck:[],given:[]});
   expect(helpFor(c,2)).toEqual({text:c.hint2,struck:[],given:[]});
   const third=helpFor(c,3),later=helpFor(c,7);expect(later,c.id).toEqual(third);
   expect(third.text,c.id).toMatch(/^함께 풀어 봐요/);
   // Nothing the learner has not tried is revealed: no answer is put in place and no untried choice is crossed out.
   expect(third.given,c.id).toEqual([]);expect(third.struck,c.id).toEqual([]);
   const wrong=c.options.map(o=>o.id).filter(id=>!c.answer.includes(id));
   if(c.mode==='choice')expect(helpFor(c,3,[...wrong,...c.answer]).struck,c.id).toEqual(wrong);
  }
 });
 it('crosses out the choices already tried first',()=>{
  const c=challenges.find(x=>x.id==='S06-a')!;
  expect(helpFor(c,3,['wide']).struck).toEqual(['wide']);expect(helpFor(c,3,['high']).struck).toEqual(['high']);
 });
});

// 2026-12-26 결론 보기와 문장 조각은 저장마다 섞는다: 같은 저장은 같은 차례, 보기는 하나도 빠지지 않고, 맞는 보기가 늘 첫 자리이지는 않다.
describe('options shuffled by save',()=>{
 it('keeps every option, repeats for one save, and moves the first option across saves',()=>{
  const two=['same','change'] as const;expect(shuffled(two,'a1S05')).toEqual(shuffled(two,'a1S05'));
  expect(new Set(Array.from({length:40},(_,i)=>shuffled(two,`save${i}S05`)[0])).size).toBe(2);
  for(const c of challenges)expect(shuffled(c.options,'k'+c.id).map(o=>o.id).sort(),c.id).toEqual(c.options.map(o=>o.id).sort());
 });
});
