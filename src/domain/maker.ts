// seen: 같은 조건으로 시험했을 때 그 재료에서 본 것(2026-12-22). 시험 기록에 두 재료를 나란히 적는다.
export interface MakerChoice {id:string;label:string;color:string;seen?:string}
export interface MakerSlot {id:string;label:string;ask?:string;shape?:'same'|'changed';look?:string;choices:MakerChoice[];accept:string[];observed:string;failure:string;
 // why: 두 재료를 모두 시험한 뒤, 본 것(관찰 근거)으로 고른 까닭을 묻는다. answer는 options 중 하나.
 why?:{ask:string;options:string[];answer:string}}
export interface MakerOrder {screen:string;title:string;npc:string;name:string;request:string;thanks:string;trial:string;watch:string;success:string;note:string;slots:MakerSlot[];
 // object: 만든 것(물체)의 이름, same: 시험마다 같게 두는 조건. 재료를 고르는 주문에만 있다.
 object?:string;same?:string}
const c=(id:string,label:string,color:string,seen?:string):MakerChoice=>({id,label,color,...(seen?{seen}:{})});

export const makerOrders:MakerOrder[]=[
 {
  screen:'S02',title:'비 오는 날의 작은 지붕',npc:'moru',name:'모루',object:'작은 지붕',same:'같은 조건 · 물의 양과 무게',
  request:'빗물이 아래로 새지 않고 지붕이 기울지 않게 만들어 줘.',
  thanks:'고마워! 덕분에 연구 수첩이 비에 젖지 않아.',
  trial:'비와 받침 시험',watch:'지붕 아래와 받침을 봐. 물이 떨어지거나 받침이 휘나요?',
  success:'아래로 물이 새지 않았고, 받침이 지붕을 받쳤어.',
  note:'같은 양의 물과 같은 무게로 시험하는 모형이에요. 실제 지붕은 두께와 연결 방법도 살펴야 해요.',
  slots:[
   {id:'roof',label:'지붕',choices:[c('cloth','수건 천','#deb6a3','물이 스며들었어요'),c('plastic','플라스틱 판','#87cdd7','물이 스며들지 않았어요')],accept:['plastic'],why:{ask:'지붕 재료를 고른 까닭은?',options:['물이 스며들지 않아서','색이 고와서','만지면 부드러워서'],answer:'물이 스며들지 않아서'},observed:'빗물이 지붕 위로 흘렀고 아래로 새지 않았어.',failure:'수건 천에 물이 스며들어 떨어졌어. 다른 조각과 비교해 봐.'},
   {id:'support',label:'받침',choices:[c('rubber','고무 막대','#f2a294','휘었어요'),c('metal','금속 막대','#a6b6c9','휘지 않았어요')],accept:['metal'],observed:'같은 무게에서도 받침이 거의 휘지 않았어.',failure:'받침이 휘어서 지붕이 기울었어. 다른 막대와 비교해 봐.'}
  ]
 },
 {
  // 2026-12-11 헷갈리는 물질 셋(젤리·꿀·스펀지)을 한 가지씩 옮겨 보고, 관찰(shape) → 판단(고체·액체)으로 알아낸다(CarryMission).
  // ask는 끝낸 재료의 한 줄 요약, look은 관찰을 다시 보게 하는 말, observed는 정리 문장, failure는 판단이 어긋났을 때 근거를 짚는 말.
  screen:'S06',title:'고체일까, 액체일까?',npc:'banguli',name:'방울이',
  request:'젤리, 꿀, 스펀지를 고체와 액체로 나눠 줘!',
  thanks:'고마워! 이제 헷갈리지 않아. 액체인 꿀만 컵에 담을게.',
  trial:'옮겨 보기',watch:'그릇을 옮겼을 때 모양이 어떻게 되는지 봐요.',
  success:'고체는 젤리와 스펀지, 액체는 꿀이에요.',
  note:'고체는 담는 그릇이 바뀌어도 모양과 크기가 그대로예요. 액체는 담는 그릇에 따라 모양이 바뀌고 양은 그대로예요. 말랑하거나 천천히 흘러도 이 기준으로 살펴봐요.',
  slots:[
   {id:'jelly',label:'젤리',ask:'모양 그대로 · 고체',shape:'same',look:'다시 봐요. 둥근 그릇에서도 네모 그릇에서도 젤리 모양은 같았어요.',choices:[c('solid','고체','#bc8d59'),c('liquid','액체','#94cdd2')],accept:['solid'],observed:'젤리는 말랑하지만 그릇이 바뀌어도 모양이 그대로예요. 그래서 고체예요.',failure:'말랑하다고 액체는 아니에요. 그릇이 바뀌어도 젤리 모양은 그대로였어요.'},
   {id:'honey',label:'꿀',ask:'그릇 모양대로 · 액체',shape:'changed',look:'다시 봐요. 꿀은 천천히 흘러서 네모 그릇 모양대로 퍼졌어요.',choices:[c('solid','고체','#bc8d59'),c('liquid','액체','#94cdd2')],accept:['liquid'],observed:'꿀은 끈적해서 천천히 흐르지만 그릇 모양대로 바뀌어요. 그래서 액체예요.',failure:'천천히 흐른다고 고체는 아니에요. 꿀은 네모 그릇 모양대로 바뀌었어요.'},
   {id:'sponge',label:'스펀지',ask:'모양 그대로 · 고체',shape:'same',look:'다시 봐요. 둥근 그릇에서도 네모 그릇에서도 스펀지 모양은 같았어요.',choices:[c('solid','고체','#bc8d59'),c('liquid','액체','#94cdd2')],accept:['solid'],observed:'스펀지는 누르면 눌리지만 놓으면 돌아오고, 그릇이 바뀌어도 모양이 그대로예요. 그래서 고체예요.',failure:'눌린다고 액체는 아니에요. 그릇이 바뀌어도 스펀지 모양은 그대로였어요.'}
  ]
 },
 {
  screen:'S08',title:'공기로 돌리는 바람개비',npc:'barami',name:'바람이',
  request:'펌프에서 나온 공기로 날개를 돌려 줘.',
  thanks:'고마워! 공기가 닿아서 바람개비가 다시 돌아.',
  trial:'공기 보내기 시험',watch:'공기가 어디로 가는지, 날개가 도는지 봐.',
  success:'공기가 날개에 닿아 날개가 돌아갔어.',
  note:'흰 점은 보이지 않는 공기의 이동을 나타낸 표시예요. 공기 자체의 색은 아니에요.',
  slots:[
   {id:'tube',label:'관',choices:[c('blocked','관 A','#cbb9a7'),c('open','관 B','#94cdd2')],accept:['open'],observed:'흰 점이 관 끝까지 이동했어.',failure:'흰 점이 관 안의 막힌 부분을 지나지 못했어. 다른 관과 비교해 봐.'},
   {id:'aim',label:'바람 나오는 곳',choices:[c('away','위쪽','#bec8df'),c('fan','날개 쪽','#f3d074')],accept:['fan'],observed:'바람이 날개에 닿았어.',failure:'바람이 날개를 빗나갔어. 바람 나오는 곳을 날개 쪽으로 돌려 봐.'}
  ]
 }
];
export function evaluateOrder(order:MakerOrder,parts:Record<string,string>){
 return order.slots.map(slot=>{const pass=slot.accept.includes(parts[slot.id]);return {id:slot.id,pass,feedback:pass?slot.observed:slot.failure};});
}
/** 까닭을 묻는 자리(why)는 두 재료를 모두 시험해 봐야 전달할 수 있다. tested는 시험한 `자리:재료` 목록이고, 아직 시험하지 않은 재료를 돌려준다. */
export function untested(order:MakerOrder,tested:string[]){return order.slots.filter(s=>s.why).flatMap(slot=>slot.choices.filter(c=>!tested.includes(`${slot.id}:${c.id}`)).map(choice=>({slot,choice})));}
/** 실패 안내에서 끝의 고칠 방향(「…봐.」)을 떼고 본 것만 남긴다. shortcut: 고칠 방향 문장이 「봐.」로 끝난다는 약속에 기댄다, 달라지면 slot에 칸을 따로 둔다. */
export const seenOnly=(failure:string)=>failure.replace(/\s+[^.!?]*봐\.$/,'');
export function validDelivery(screen:string,parts:Record<string,string>){const order=makerOrders.find(o=>o.screen===screen);return !!order&&order.slots.every(s=>s.choices.some(c=>c.id===parts[s.id]))&&evaluateOrder(order,parts).every(r=>r.pass);}

/** Parts placed on a bench but not delivered yet (B14). Keeps only known slots and choices of a real order; anything else is dropped. */
export function cleanDraft(screen:string,parts:unknown):Record<string,string>{
 const order=makerOrders.find(o=>o.screen===screen);if(!order||!parts||typeof parts!=='object'||Array.isArray(parts))return {};
 return Object.fromEntries(Object.entries(parts as Record<string,unknown>).filter(([slot,id])=>typeof id==='string'&&!!order.slots.find(s=>s.id===slot)?.choices.some(c=>c.id===id))) as Record<string,string>;
}
