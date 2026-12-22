import {test,expect} from 'vitest';
import {makerOrders,evaluateOrder,validDelivery,untested,seenOnly} from '../src/domain/maker';
import {freshSave,reduceSave,demoSave} from '../src/domain/model';
import {decodeSave} from '../src/services/storage';
for(const order of makerOrders){
 test(order.screen+' accepts tested function and rejects each wrong part',()=>{const parts=Object.fromEntries(order.slots.map(s=>[s.id,s.accept[0]]));expect(validDelivery(order.screen,parts)).toBe(true);for(const slot of order.slots){const wrong=slot.choices.find(c=>!slot.accept.includes(c.id))!;const failed={...parts,[slot.id]:wrong.id};expect(validDelivery(order.screen,failed)).toBe(false);expect(evaluateOrder(order,failed).find(r=>r.id===slot.id)?.feedback).toBe(slot.failure);}});
 test(order.screen+' cannot bypass investigation or forge delivery',()=>{let s=freshSave();const parts=Object.fromEntries(order.slots.map(s=>[s.id,s.accept[0]]));expect(reduceSave(s,{type:'deliver',screen:order.screen,parts,attempts:1}).deliveries).toEqual({});s=demoSave(s.settings);s=reduceSave(s,{type:'navigate',route:order.screen as never},true);s=reduceSave(s,{type:'deliver',screen:order.screen,parts,attempts:2},true);expect(s.deliveries[order.screen].attempts).toBe(2);expect(s.observations).toEqual(demoSave(s.settings).observations);});
}
test('old student saves keep progress with empty delivery archive',()=>{const s=freshSave();const old=JSON.parse(JSON.stringify(s));delete old.deliveries;expect(decodeSave(JSON.stringify(old)).deliveries).toEqual({});});
test('invalid delivery records are discarded without losing student data',()=>{const s=freshSave();s.name='연구원';s.deliveries={S02:{parts:{roof:'wrong'},attempts:1}};expect(decodeSave(JSON.stringify(s)).name).toBe('연구원');expect(decodeSave(JSON.stringify(s)).deliveries).toEqual({});});
// 2026-12-11 S06은 「고체일까, 액체일까」 판단으로 바뀌었다. 앞선 두 번의 전달 기록(받침·컵 / 받침 위·컵 속)도 끝낸 것으로 읽는다.
for(const parts of [{tray:'solid',cup:'closed'},{jelly:'flat',honey:'cup',sponge:'flat'}] as Record<string,string>[])
 test('a delivery saved before the S06 order changed is still a finished delivery: '+Object.keys(parts)[0],()=>{const s=freshSave();s.deliveries={S06:{parts,attempts:2}};expect(decodeSave(JSON.stringify(s)).deliveries.S06).toEqual({parts:{jelly:'solid',honey:'liquid',sponge:'solid'},attempts:2});});
test('S06 judges solid or liquid from what the move showed',()=>{const o=makerOrders.find(o=>o.screen==='S06')!;
 expect(o.slots.map(s=>[s.id,s.choices.map(c=>c.id),s.accept,s.shape])).toEqual([['jelly',['solid','liquid'],['solid'],'same'],['honey',['solid','liquid'],['liquid'],'changed'],['sponge',['solid','liquid'],['solid'],'same']]);
 // 모양이 그대로이면 고체, 그릇 모양대로 바뀌면 액체: 관찰과 판단이 어긋나지 않는다.
 for(const s of o.slots)expect(s.accept).toEqual([s.shape==='same'?'solid':'liquid']);
 for(const text of o.slots.flatMap(s=>[s.ask,s.observed,s.failure,s.look]))expect(text).toBeTruthy();});
// 2026-12-09 S08은 그림 속 물건을 직접 만지게 바뀌었다. 저장에 쓰는 자리·부품 id는 그대로여야 한다.
test('S08 keeps the saved slot and part ids',()=>{const o=makerOrders.find(o=>o.screen==='S08')!;expect(o.slots.map(s=>[s.id,s.choices.map(c=>c.id),s.accept])).toEqual([['tube',['blocked','open'],['open']],['aim',['away','fan'],['fan']]]);});
// 2026-12-22 두 재료를 같은 조건으로 시험한 뒤 관찰 근거로 고른다: 지붕(S02)은 두 재료를 모두 시험해야 전달할 수 있다.
test('the roof order asks for both materials to be tested, then for a reason that was observed',()=>{
 const roof=makerOrders.find(o=>o.screen==='S02')!,labels=(tested:string[])=>untested(roof,tested).map(x=>x.choice.id);
 expect(labels([])).toEqual(['cloth','plastic']);expect(labels(['roof:plastic','support:metal'])).toEqual(['cloth']);expect(labels(['roof:plastic','roof:cloth'])).toEqual([]);
 expect(roof.object).toBeTruthy();expect(roof.same).toContain('같은 조건');
 for(const order of makerOrders)for(const slot of order.slots.filter(s=>s.why)){expect(slot.why!.options).toContain(slot.why!.answer);for(const choice of slot.choices)expect(choice.seen,choice.id).toBeTruthy();}
 for(const order of makerOrders.filter(o=>o.screen!=='S02'))expect(untested(order,[])).toEqual([]);
});
// 2026-12-22 두 재료를 다 시험한 자리의 실패 안내: 고칠 방향(「…봐.」)만 떼고, 관찰이 둘째 문장에 있는 글(S05)은 그대로 둔다.
test('seenOnly drops only a trailing hint and never the observation',()=>{
 expect(seenOnly('수건 천에 물이 스며들어 떨어졌어. 다른 조각과 비교해 봐.')).toBe('수건 천에 물이 스며들어 떨어졌어.');
 for(const f of makerOrders.flatMap(o=>o.slots.map(s=>s.failure))){const seen=seenOnly(f);expect(seen.length).toBeGreaterThan(8);expect(f.startsWith(seen)).toBe(true);if(!f.endsWith('봐.'))expect(seen).toBe(f);}
});
