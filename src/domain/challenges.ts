import type {Screen} from './model';

export interface ChallengeOption {id:string;label:string;group?:string}
export interface Challenge {
 id:string;screen:Screen;title:string;prompt:string;mode:'choice'|'multi'|'sequence'|'classify';
 options:ChallengeOption[];answer:string[];groups?:{id:string;label:string}[];hint:string;hint2:string;success:string;
}
export const challenges:Challenge[]=[
 {id:'S01-a',screen:'S01',title:'연필도 부분별로',prompt:'이 예시 연필은 어떻게 살펴볼까요?',mode:'choice',options:[{id:'parts',label:'부분으로 나누고, 부분마다 성질을 살펴봐요'},{id:'color',label:'색으로 나누고, 색이 같은 곳은 같은 재료라고 해요'},{id:'name',label:'연필이라는 이름만 적어요'}],answer:['parts'],hint:'우산도 색보다 부분마다 성질을 살펴봤어요.',hint2:'우산 천과 살도 부분마다 접히는지, 단단한지 봤어요.',success:'우산처럼 부분마다 나누어 보면 여러 재료가 보여요.'},
 {id:'S01-c',screen:'S01',title:'연필의 재료 찾기',prompt:'이 예시 연필의 부분을 재료 칸에 놓아요.',mode:'classify',options:[{id:'lead',label:'연필심'},{id:'body',label:'연필 몸통'},{id:'eraser',label:'끝의 지우개'},{id:'band',label:'지우개를 감싼 띠'}],groups:[{id:'wood',label:'나무'},{id:'rubber',label:'고무'},{id:'graphite',label:'흑연'},{id:'metal',label:'금속'}],answer:['lead:graphite','body:wood','eraser:rubber','band:metal'],hint:'손잡이의 나뭇결, 살의 반짝임을 떠올려요.',hint2:'말랑한 곳, 반짝이는 곳, 나뭇결이 보이는 곳을 찾아봐요.',success:'나무·고무·금속은 보고 찾았고, 심에는 흑연이 들어 있어요.'},
 // 2026-11-30 새 적용 문항: 처음 보는 생활용품. 부품 이름에 재료명을 넣지 않고 관찰한 성질만 준다. S01-d에서 고른 부품이 S01-e의 근거 고르기로 이어진다.
 {id:'S01-d',screen:'S01',title:'처음 보는 도구',prompt:'처음 보는 ‘유리창 물기 밀대’예요. 유리에 꼭 붙어 물기를 밀 부품은?',mode:'choice',options:[{id:'blade',label:'끝의 얇은 날: 누르면 부드럽게 휘어요'},{id:'bar',label:'긴 막대: 눌러도 휘지 않아요'}],answer:['blade'],hint:'부품마다 맡은 일이 달랐어요. 유리에 꼭 붙으려면?',hint2:'휘는 쪽과 안 휘는 쪽 중 유리에 꼭 붙는 쪽은?',success:'‘누르면 휜다’가 유리에 꼭 붙는 단서였어요.'},
 {id:'S01-e',screen:'S01',title:'고른 근거 말하기',prompt:'‘끝의 얇은 날’을 어떤 성질로 골랐나요?',mode:'choice',options:[{id:'bend',label:'부드럽게 휘어서 유리에 빈틈없이 닿아요'},{id:'color',label:'색이 진해서 눈에 잘 띄어요'},{id:'hard',label:'단단해서 모양이 변하지 않아요'}],answer:['bend'],hint:'우산도 색보다 접히는지, 단단한지를 봤어요.',hint2:'날이 안 휘면 유리와 날 사이에 틈이 생겨요.',success:'부드럽게 휘어 유리에 틈 없이 닿지요. 쓰임에 맞는 성질이 근거예요.'},
 {id:'S02-a',screen:'S02',title:'물체와 재료 나누기',prompt:'카드를 ‘물체’와 ‘재료’ 칸에 나누어요.',mode:'classify',options:[{id:'umbrella',label:'우산'},{id:'wood',label:'나무'},{id:'cup',label:'컵'},{id:'metal',label:'금속'}],groups:[{id:'object',label:'물체'},{id:'material',label:'재료'}],answer:['umbrella:object','wood:material','cup:object','metal:material'],hint:'「무엇으로 만들었나요?」의 답이 되는 카드는?',hint2:'물체는 쓰는 물건, 재료는 그것을 만드는 물질이에요.',success:'우산·컵은 물체, 우산을 만든 천처럼 나무·금속은 재료예요.'},
 {id:'S02-c',screen:'S02',title:'같은 재료끼리',prompt:'금속으로 만든 물체 두 개를 골라요.',mode:'multi',options:[{id:'clip',label:'클립'},{id:'nail',label:'못'},{id:'chopsticks',label:'젓가락'},{id:'gloves',label:'장갑'}],answer:['clip','nail'],hint:'우산살처럼 단단하고 반짝이는 재료를 떠올려요.',hint2:'결이 보이는 것, 말랑한 것, 반짝이는 것으로 나눠 봐요.',success:'단단하고 반짝이는 클립과 못은 둘 다 금속이에요.'},
 {id:'S03-a',screen:'S03',title:'공정하게 비교하기',prompt:'물 스며들기 비교! 같게 맞출 조건 두 개는?',mode:'multi',options:[{id:'water',label:'떨어뜨리는 물의 양'},{id:'time',label:'떨어뜨린 뒤 기다리는 시간'},{id:'sample',label:'비교하는 재료의 종류'},{id:'result',label:'물이 스며든 정도'}],answer:['water','time'],hint:'방법에서 같게 할 것을 찾아요.',hint2:'한쪽에만 물을 많이 떨어뜨리면 어떻게 될까요?',success:'시험실처럼 재료만 바꾸고 물의 양과 시간은 같게 했어요.'},
 {id:'S03-b',screen:'S03',title:'실험 짝짓기',prompt:'성질을 알맞은 실험에 연결해요.',mode:'classify',options:[{id:'transparent',label:'비쳐 보이는지'},{id:'restore',label:'되돌아오는지'},{id:'absorb',label:'스며드는지'}],groups:[{id:'light',label:'빛 비추기'},{id:'press',label:'누르고 놓기'},{id:'drop',label:'물방울 떨어뜨리기'}],answer:['transparent:light','restore:press','absorb:drop'],hint:'확인할 모습이 드러나는 실험을 골라요.',hint2:'뒤쪽이 보이려면 무엇을 비춰야 할까요?',success:'궁금한 성질에 맞는 실험을 골랐어요.'},
 {id:'S04-c',screen:'S04',title:'장화는 왜 고무일까',prompt:'장화를 고무로 만드는 까닭은?',mode:'choice',options:[{id:'rubber',label:'물이 스며들지 않고 잘 구부러져서'},{id:'clear',label:'빛이 잘 통과해서'},{id:'hard',label:'단단해서 구부러지지 않아서'}],answer:['rubber'],hint:'고무에 물방울을 떨어뜨리고 눌렀을 때를 떠올려요.',hint2:'장화는 발이 젖으면 안 되고, 걸을 때 발목이 움직여요.',success:'고무는 물이 스며들지 않고 눌러도 돌아왔지요. 그래서 장화에 알맞아요.'},
 {id:'S04-d',screen:'S04',title:'관찰창 후보 고르기',prompt:'관찰창 재료로 알맞은 것 두 개를 골라요.',mode:'multi',options:[{id:'glass',label:'투명 유리'},{id:'plastic',label:'투명 플라스틱'},{id:'wood',label:'나무판'},{id:'metal',label:'금속판'}],answer:['glass','plastic'],hint:'빛 비추기에서 뒤쪽 그림이 보인 재료를 떠올려요.',hint2:'나무판 뒤의 별은 안 보였어요. 별이 보인 재료는?',success:'빛 비추기에서 둘 다 뒤쪽이 보였지요. 둘 다 관찰창이 돼요.'},
 {id:'S05-a',screen:'S05',title:'구슬을 옮겨도',prompt:'넓은 그릇으로 옮긴 쇠구슬, 무엇이 달라졌나요?',mode:'choice',options:[{id:'place',label:'놓인 곳만 달라지고 모양과 크기는 그대로예요'},{id:'shape',label:'그릇 모양에 맞추어 구슬이 납작해져요'},{id:'amount',label:'넓은 그릇에 넣으면 구슬이 커져요'}],answer:['place'],hint:'나무토막을 옮겼을 때 윤곽이 어땠는지 떠올려요.',hint2:'점선과 옮긴 구슬의 모양·크기를 견주어 봐요.',success:'옮겨도 점선에 꼭 맞았지요. 고체는 모양과 부피가 그대로예요.'},
 {id:'S05-c',screen:'S05',title:'고체와 액체 나누기',prompt:'옮기면 어떻게 될지 생각하며 나누어요.',mode:'classify',options:[{id:'stone',label:'돌멩이'},{id:'milk',label:'우유'},{id:'block',label:'나무토막'},{id:'juice',label:'주스'}],groups:[{id:'solid',label:'고체 · 모양 그대로'},{id:'liquid',label:'액체 · 모양이 변함'}],answer:['stone:solid','milk:liquid','block:solid','juice:liquid'],hint:'옮겨도 모양이 그대로일까요?',hint2:'우유를 접시에 부으면? 돌멩이를 접시에 옮기면?',success:'옮겨도 그대로면 고체, 바뀌면 액체예요.'},
 {id:'S06-a',screen:'S06',title:'물높이의 함정',prompt:'길쭉한 용기로 옮기니 물이 높아졌어요. 양은 어떻게 비교해요?',mode:'choice',options:[{id:'return',label:'처음 컵에 다시 부어 점선과 비교해요'},{id:'high',label:'높아졌으니 양이 늘었다고 해요'},{id:'wide',label:'넓은 용기의 물이 언제나 더 많다고 해요'}],answer:['return'],hint:'처음 컵으로 되돌렸을 때 점선을 떠올려요.',hint2:'처음 컵에 돌아온 물은 점선과 어땠나요?',success:'높아 보였던 물도 처음 컵에선 점선에 맞았지요. 양은 같아요.'},
 {id:'S06-b',screen:'S06',title:'모래는 고체일까',prompt:'모래가 고체라는 근거 두 개를 골라요.',mode:'multi',options:[{id:'grain',label:'알갱이 하나하나는 모양이 그대로예요'},{id:'zoom',label:'더미 모양이 바뀌는 건 알갱이 자리가 바뀌어서예요'},{id:'pour',label:'부을 수 있으면 모두 액체예요'},{id:'small',label:'작은 것은 모두 액체예요'}],answer:['grain','zoom'],hint:'돋보기로 본 알갱이 하나를 살펴봐요.',hint2:'더미는 모양이 달랐어요. 알갱이 하나는 변했나요?',success:'돋보기로 본 모래알은 모양이 그대로였지요. 알갱이 하나하나가 고체예요.'},
 {id:'S07-a',screen:'S07',title:'빈 컵의 비밀',prompt:'거꾸로 넣은 컵 속 휴지가 젖지 않은 까닭은?',mode:'choice',options:[{id:'air',label:'컵 안의 공기가 공간을 차지하고 있어서'},{id:'empty',label:'컵 속에는 아무것도 없어서'},{id:'never',label:'물은 컵 안에 절대 못 들어가서'}],answer:['air'],hint:'물이 들어오고 위쪽에 남은 공간을 다시 봐요.',hint2:'물은 입구 쪽에만 들어왔어요. 위쪽을 먼저 차지한 것은?',success:'물은 입구 쪽에만 조금 들어왔지요. 보이지 않는 공기가 컵 안을 차지했어요.'},
 {id:'S07-c',screen:'S07',title:'공기가 있다는 증거',prompt:'공기가 자리를 차지해 생기는 일 두 개는?',mode:'multi',options:[{id:'balloon',label:'풍선을 불면 크게 부풀어요'},{id:'bottle',label:'뚜껑을 꼭 닫은 빈 페트병은 꾹 눌러도 끝까지 찌그러지지 않아요'},{id:'ice',label:'얼음을 두면 녹아서 물이 돼요'},{id:'stone',label:'돌은 물에 넣으면 가라앉아요'}],answer:['balloon','bottle'],hint:'빈 곳에 공기가 든 예를 찾아요.',hint2:'얼음과 돌은 공기와 상관없어요. 공기로 부풀거나 버티는 것은?',success:'풍선과 닫힌 페트병 속 공기도 컵 속 공기처럼 공간을 차지해요.'},
 {id:'S08-a',screen:'S08',title:'공기가 빠져나가면',prompt:'컵을 살짝 기울이면? 차례로 놓아요.',mode:'sequence',options:[{id:'water',label:'그 자리에 물이 들어와요'},{id:'open',label:'컵을 살짝 기울여요'},{id:'air',label:'공기 방울이 빠져나와요'}],answer:['open','air','water'],hint:'기울인 컵에서 먼저 나온 것은?',hint2:'물이 들어오려면 무엇이 먼저 나가야 할까요?',success:'공기가 빠진 자리로 물이 들어와 휴지가 젖었지요. 공기도 공간을 차지해요.'},
 {id:'S08-c',screen:'S08',title:'세 가지 상태',prompt:'각 설명을 알맞은 칸에 놓아요.',mode:'classify',options:[{id:'fixed',label:'모양이 그대로'},{id:'pour',label:'모양은 변해도 양은 같아요'},{id:'fill',label:'안 보여도 그릇을 채워요'}],groups:[{id:'solid',label:'고체'},{id:'liquid',label:'액체'},{id:'gas',label:'기체'}],answer:['fixed:solid','pour:liquid','fill:gas'],hint:'나무토막, 부은 물, 컵 속 공기를 떠올려요.',hint2:'나무토막은 그대로, 물은 그릇 따라 바뀌었어요. 공기는?',success:'모양과 채우는 방식이 달라요.'},
 // 2026-12-11 공기 물대포: 물대포를 이룬 세 가지 상태, 공기가 새는 마개, 공기가 자리를 차지하는 다른 예, 물이 나가는 차례.
 {id:'S09-d',screen:'S09',title:'물대포 속 세 가지',prompt:'세 가지를 알맞은 칸에 놓아요.',mode:'classify',options:[{id:'bottle',label:'플라스틱 병'},{id:'water',label:'병 속의 물'},{id:'air',label:'펌프로 넣은 공기'}],groups:[{id:'solid',label:'고체'},{id:'liquid',label:'액체'},{id:'gas',label:'기체'}],answer:['bottle:solid','water:liquid','air:gas'],hint:'그릇 따라 모양이 바뀌는지 떠올려요.',hint2:'병은 모양이 그대로, 물은 그릇 따라 바뀌어요. 공기는?',success:'병은 고체, 물은 액체, 공기는 기체예요. 셋이 함께 일해요.'},
 {id:'S09-e',screen:'S09',title:'물이 안 나와요',prompt:'마개 옆에서 ‘쉬익’ 소리만 나고 물이 안 나와요. 어떻게 고칠까요?',mode:'choice',options:[{id:'rubber',label:'입구에 꼭 맞는 고무 마개로 바꿔요'},{id:'more',label:'물을 더 부어요'},{id:'box',label:'병을 종이 상자로 바꿔요'}],answer:['rubber'],hint:'‘쉬익’은 무엇이 빠져나가는 소리일까요?',hint2:'공기가 틈으로 새면 병에 모이지 못해요.',success:'공기가 새지 않아야 병에 모여 물을 밀어내요.'},
 {id:'S10-d',screen:'S10',title:'자전거 바퀴',prompt:'바퀴에 공기를 넣으면 빵빵해져요. 왜 그럴까요?',mode:'choice',options:[{id:'space',label:'넣은 공기가 바퀴 안의 자리를 차지해서'},{id:'vanish',label:'공기는 들어가자마자 사라져서'},{id:'hard',label:'공기가 바퀴 고무를 금속으로 바꿔서'}],answer:['space'],hint:'물대포 병 안에서 공기가 어떻게 했는지 떠올려요.',hint2:'공기를 넣을수록 병 위쪽 공기 자리가 커졌어요.',success:'물대포 병처럼 바퀴에 넣은 공기도 자리를 차지해요.'},
 {id:'S10-e',screen:'S10',title:'물이 나가는 차례',prompt:'물대포 속 일을 차례로 놓아요.',mode:'sequence',options:[{id:'out',label:'물이 관 밖으로 밀려 나가요'},{id:'pump',label:'펌프를 눌러 공기를 넣어요'},{id:'top',label:'공기가 병 위쪽 자리를 차지해요'}],answer:['pump','top','out'],hint:'쏠 때 맨 먼저 누른 것은 무엇이었나요?',hint2:'펌프를 누르면 공기가 들어가요. 그다음은?',success:'펌프로 넣은 공기가 병 위쪽을 차지하자 물이 밀려 나갔어요.'},
];
// Cards replaced in 2026-11 for standards fit. Old saves may still name them.
export const retiredChallengeIds=['S01-b','S02-b','S04-a','S04-b','S05-b','S07-b','S08-b','S09-a','S09-b','S09-c','S10-a','S10-b','S10-c'];
/** 저장마다 같은 차례로 섞는다(seed = 저장의 attemptId + 문제). 답이 늘 같은 자리에 있지 않게 한다. */
export function shuffled<T>(options:readonly T[],seed:string):T[]{
 let n=[...seed].reduce((sum,c)=>(sum*31+c.charCodeAt(0))>>>0,23);const items=[...options];
 for(let i=items.length-1;i>0;i--){n=(Math.imul(n,1664525)+1013904223)>>>0;const j=(n>>>16)%(i+1);/* 아래 비트는 주기가 짧아 4지선다가 치우친다 */[items[i],items[j]]=[items[j],items[i]];}return items;
}
export const challengesFor=(screen:Screen)=>challenges.filter(c=>c.screen===screen);
// One line per wrong choice (L3, 2026-12-01): why that pick does not fit what the learner saw, as a place to look again.
const WHY:Record<string,Record<string,string>>={
 'S01-a':{color:'색이 같아도 재료가 같은지는 알 수 없어요.',name:'이름만으로는 재료를 알 수 없어요.'},
 'S01-d':{bar:'안 휘는 막대가 유리에 꼭 붙을 수 있을까요?'},
 'S01-e':{color:'색과 물기 밀기는 무슨 관계일까요?',hard:'날이 안 휘면 유리와 날 사이가 어떻게 될까요?'},
 'S04-c':{clear:'장화 속이 보여야 할 까닭이 있을까요?',hard:'장화가 안 구부러지면 걸을 때 어떨까요?'},
 'S05-a':{shape:'구슬이 점선보다 납작해졌는지 다시 봐요.',amount:'구슬이 점선보다 커졌는지 다시 봐요.'},
 'S06-a':{high:'높이만 보고 양을 말해도 될까요?',wide:'그릇 모양만으로 양을 정할 수 있을까요?'},
 'S07-a':{empty:'정말 비어 있었다면 물이 어디까지 찼을까요?',never:'입구 쪽으로 물이 조금 들어온 모습을 떠올려요.'},
 'S09-e':{more:'물은 충분해요. 마개 옆으로 무엇이 새나요?',box:'종이 상자는 젖어요. 새는 곳은 마개 옆이에요.'},
 'S10-d':{vanish:'공기가 사라지면 바퀴가 빵빵해질까요?',hard:'공기를 넣어도 바퀴는 고무예요. 무엇이 늘었을까요?'},
};
/** The line about the first wrong pick, or '' when nothing wrong was picked (sequence: the first step out of order). */
function missLead(c:Challenge,picked:string[]){
 const bad=c.mode==='sequence'?picked.find((x,i)=>c.answer[i]!==x):picked.find(x=>!c.answer.includes(x));
 const o=bad&&c.options.find(o=>o.id===bad.split(':')[0]);if(!o)return '';
 if(c.mode==='choice')return WHY[c.id]?.[o.id]?WHY[c.id][o.id]+' ':'';
 return `‘${o.label}’ ${c.mode==='classify'?'자리를 ':c.mode==='sequence'?'차례를 ':''}다시 봐요. `;
}
/** What a wrong answer gets, by how many times this question was missed (D: never the answer itself).
 * 1st: where to look again. 2nd: a clue to compare, and the wrong picks are shown. 3rd on: half is solved together.
 * `struck` = wrong choices to cross out, `given` = answers put in place for the learner.
 * `picked` = this try's answer: the 1st miss speaks to the wrong pick itself (L3), still without naming the answer. */
export function helpFor(c:Challenge,misses:number,tried:string[]=[],picked:string[]=[]):{text:string;struck:string[];given:string[]}{
 // A choice's own reason already says where to look, so it comes alone: one clue at a time, fewer words on screen.
 if(misses<=1){const lead=missLead(c,picked);return {text:c.mode==='choice'&&lead?lead.trim():lead+c.hint,struck:[],given:[]};}
 if(misses===2)return {text:c.hint2,struck:[],given:[]};
 // 2026-12-11 Q1: from the third miss nothing new is revealed. Only the choices the learner already tried are crossed out,
 // and ChallengePanel keeps what they placed right; the rest they find themselves.
 if(c.mode==='choice')return {text:'함께 풀어 봐요. 골라 본 보기는 지웠어요.',struck:c.options.map(o=>o.id).filter(id=>!c.answer.includes(id)&&tried.includes(id)),given:[]};
 return {text:'함께 풀어 봐요. 맞힌 것은 그대로 두었어요.',struck:[],given:[]};
}
export function correctChallenge(c:Challenge,answer:string[]){
 if(answer.length!==c.answer.length||new Set(answer).size!==answer.length)return false;
 return c.mode==='sequence'?answer.every((id,i)=>id===c.answer[i]):c.answer.every(id=>answer.includes(id));
}
