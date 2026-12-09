export interface MakerChoice {id:string;label:string;color:string}
export interface MakerSlot {id:string;label:string;ask?:string;choices:MakerChoice[];accept:string[];observed:string;failure:string}
export interface MakerOrder {screen:string;title:string;npc:string;name:string;request:string;thanks:string;trial:string;watch:string;success:string;note:string;slots:MakerSlot[]}
const c=(id:string,label:string,color:string):MakerChoice=>({id,label,color});

export const makerOrders:MakerOrder[]=[
 {
  screen:'S02',title:'비 오는 날의 작은 지붕',npc:'moru',name:'모루',
  request:'빗물이 아래로 새지 않고 지붕이 기울지 않게 만들어 줘.',
  thanks:'고마워! 덕분에 연구 수첩이 비에 젖지 않아.',
  trial:'비와 받침 시험',watch:'지붕 아래와 받침을 봐. 물이 떨어지거나 받침이 휘나요?',
  success:'아래로 물이 새지 않았고, 받침이 지붕을 받쳤어.',
  note:'같은 양의 물과 같은 무게로 시험하는 모형이에요. 실제 지붕은 두께와 연결 방법도 살펴야 해요.',
  slots:[
   {id:'roof',label:'지붕',choices:[c('cloth','수건 천','#deb6a3'),c('plastic','플라스틱 판','#87cdd7')],accept:['plastic'],observed:'빗물이 지붕 위로 흘렀고 아래로 새지 않았어.',failure:'수건 천에는 물이 스며들어 아래로 떨어졌어. 물이 스며들지 않는 조각을 찾아봐.'},
   {id:'support',label:'받침',choices:[c('rubber','고무 막대','#f2a294'),c('metal','금속 막대','#a6b6c9')],accept:['metal'],observed:'같은 무게에서도 받침이 거의 휘지 않았어.',failure:'받침이 휘어서 지붕이 기울었어. 다른 막대와 비교해 봐.'}
  ]
 },
 {
  // 2026-12-09 헷갈리는 물질 셋을 네모 그릇에 옮겨 본 뒤(CarryMission), 컵 하나를 꼭 필요한 것에만 쓴다. ask는 옮겨 본 결과 한 줄.
  screen:'S06',title:'흘리지 않는 운반대',npc:'banguli',name:'방울이',
  request:'젤리, 꿀, 스펀지를 옮겨 줘. 컵은 하나뿐이야!',
  thanks:'고마워! 하나도 흘리지 않고 받았어.',
  trial:'운반 시험',watch:'운반대를 옮기는 중이야. 흐르는 게 있는지 봐!',
  success:'셋 다 흘리지 않고 도착했어!',
  note:'옮겨도 모양이 그대로이면 받침에 그냥 올리고, 그릇 모양대로 바뀌면 컵에 담아요. 젤리는 고체와 액체의 성질을 함께 가진 물질이라 여기서는 ‘옮겨도 모양이 그대로였다’는 관찰만 써요.',
  slots:[
   {id:'jelly',label:'젤리',ask:'말랑하지만 모양 그대로',choices:[c('flat','받침 위','#bc8d59'),c('cup','컵 속','#94cdd2')],accept:['flat'],observed:'젤리는 모양 그대로 도착했어.',failure:'젤리는 컵 없이도 모양이 그대로야. 컵은 하나뿐이야!'},
   {id:'honey',label:'꿀',ask:'천천히 흘러 그릇 모양대로',choices:[c('flat','받침 위','#bc8d59'),c('cup','컵 속','#94cdd2')],accept:['cup'],observed:'꿀은 컵에 담겨 흐르지 않았어.',failure:'꿀이 받침 위에서 흘러내렸어!'},
   {id:'sponge',label:'스펀지',ask:'폭신하지만 모양 그대로',choices:[c('flat','받침 위','#bc8d59'),c('cup','컵 속','#94cdd2')],accept:['flat'],observed:'스펀지는 모양 그대로 도착했어.',failure:'스펀지는 컵 없이도 모양이 그대로야. 컵은 하나뿐이야!'}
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
export function validDelivery(screen:string,parts:Record<string,string>){const order=makerOrders.find(o=>o.screen===screen);return !!order&&order.slots.every(s=>s.choices.some(c=>c.id===parts[s.id]))&&evaluateOrder(order,parts).every(r=>r.pass);}

/** Parts placed on a bench but not delivered yet (B14). Keeps only known slots and choices of a real order; anything else is dropped. */
export function cleanDraft(screen:string,parts:unknown):Record<string,string>{
 const order=makerOrders.find(o=>o.screen===screen);if(!order||!parts||typeof parts!=='object'||Array.isArray(parts))return {};
 return Object.fromEntries(Object.entries(parts as Record<string,unknown>).filter(([slot,id])=>typeof id==='string'&&!!order.slots.find(s=>s.id===slot)?.choices.some(c=>c.id===id))) as Record<string,string>;
}
