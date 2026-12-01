import type {Screen} from './model';

export interface ChallengeOption {id:string;label:string;group?:string}
export interface Challenge {
 id:string;screen:Screen;title:string;prompt:string;mode:'choice'|'multi'|'sequence'|'classify';
 options:ChallengeOption[];answer:string[];groups?:{id:string;label:string}[];hint:string;hint2:string;success:string;
}
export const challenges:Challenge[]=[
 {id:'S01-a',screen:'S01',title:'연필도 부분별로',prompt:'이 예시 연필은 무엇으로 만들었을까요? 어떻게 나누어 살펴볼까요?',mode:'choice',options:[{id:'parts',label:'부분으로 나누고, 부분마다 성질을 살펴봐요'},{id:'color',label:'색으로 나누고, 색이 같은 곳은 같은 재료라고 해요'},{id:'name',label:'연필이라는 이름만 적어요'}],answer:['parts'],hint:'우산을 살펴볼 때 색보다 천이 접히는지, 살이 단단한지를 부분마다 살펴봤어요. 이 예시 연필에서도 서로 다른 부분을 찾아봐요.',hint2:'우산 천과 살은 색이 달라도, 같아도 재료를 색으로 정하지 않았어요. 접히는지, 단단한지처럼 부분마다 살펴본 것을 떠올려요.',success:'우산도 부분마다 접히는지, 단단한지가 달랐지요. 이 예시 연필도 부분으로 나누어 살펴보면 여러 재료를 찾을 수 있어요.'},
 {id:'S01-c',screen:'S01',title:'연필의 재료 찾기',prompt:'이 예시 연필의 각 부분을 알맞은 재료 칸에 놓아요. 글씨가 써지는 까만 심에는 ‘흑연’이 들어 있어요.',mode:'classify',options:[{id:'lead',label:'연필심'},{id:'body',label:'연필 몸통'},{id:'eraser',label:'끝의 지우개'},{id:'band',label:'지우개를 감싼 띠'}],groups:[{id:'wood',label:'나무'},{id:'rubber',label:'고무'},{id:'graphite',label:'흑연'},{id:'metal',label:'금속'}],answer:['lead:graphite','body:wood','eraser:rubber','band:metal'],hint:'우산 손잡이의 나뭇결, 살의 반짝임을 떠올려요. 연필에서 그런 모습이 보이는 곳은 어디일까요?',hint2:'말랑해서 글씨를 지우는 곳, 반짝이며 단단하게 감싼 곳, 나뭇결이 보이는 곳을 하나씩 찾아봐요.',success:'이 예시 연필에서 나무·고무·금속을 관찰했어요. 연필심에는 흑연이 들어 있어요.'},
 // 2026-11-30 새 적용 문항: 처음 보는 생활용품. 부품 이름에 재료명을 넣지 않고 관찰한 성질만 준다. S01-d에서 고른 부품이 S01-e의 근거 고르기로 이어진다.
 {id:'S01-d',screen:'S01',title:'처음 보는 도구의 부품 고르기',prompt:'처음 보는 ‘유리창 물기 밀대’예요. 유리에 빈틈없이 닿아 물기를 밀어낼 부품은 어느 쪽일까요?',mode:'choice',options:[{id:'blade',label:'끝의 얇은 날: 누르면 부드럽게 휘어요'},{id:'bar',label:'긴 막대: 눌러도 휘지 않아요'}],answer:['blade'],hint:'우산 천은 접히고 살은 단단했어요. 부품마다 맡은 일이 달랐죠. 유리에 빈틈없이 닿으려면 어떤 부품이 알맞을까요?',hint2:'두 부품의 설명을 견주어 봐요. 휘는 쪽과 안 휘는 쪽 가운데, 울퉁불퉁한 곳에도 꼭 붙는 것은 어느 쪽일까요?',success:'‘누르면 부드럽게 휜다’는 설명이 유리에 빈틈없이 닿는 단서였어요. 다음 의뢰에서 그 근거를 말해 봐요.'},
 {id:'S01-e',screen:'S01',title:'고른 근거 말하기',prompt:'방금 고른 ‘끝의 얇은 날’로 유리창의 물기를 밀어내려고 해요. 어떤 성질을 근거로 골랐나요?',mode:'choice',options:[{id:'bend',label:'부드럽게 휘어서 유리에 빈틈없이 닿아요'},{id:'color',label:'색이 진해서 눈에 잘 띄어요'},{id:'hard',label:'단단해서 모양이 변하지 않아요'}],answer:['bend'],hint:'우산 부품을 살펴볼 때 색보다 접히는지, 단단한지를 봤어요. 물기를 밀어내는 일에 필요한 성질을 골라요.',hint2:'색은 물기를 밀어내는 일과 상관이 없어요. 단단해서 안 휘면 유리와의 사이에 틈이 생겨요.',success:'날이 부드럽게 휘어서 유리와 틈 없이 닿지요. 이렇게 쓰임에 맞는 성질이 부품을 고르는 근거예요.'},
 {id:'S02-a',screen:'S02',title:'물체와 재료 나누기',prompt:'이름 카드를 ‘물체’와 ‘재료’ 칸에 나누어 놓아요.',mode:'classify',options:[{id:'umbrella',label:'우산'},{id:'wood',label:'나무'},{id:'cup',label:'컵'},{id:'metal',label:'금속'}],groups:[{id:'object',label:'물체'},{id:'material',label:'재료'}],answer:['umbrella:object','wood:material','cup:object','metal:material'],hint:'「무엇으로 만들었나요?」라고 물었을 때 답이 되는 카드는 어느 쪽일까요?',hint2:'물체는 쓰임이 있는 물건이고, 재료는 그 물건을 만드는 물질이에요. 우산은 쓰는 물건일까요, 만드는 물질일까요?',success:'우산을 만든 천·금속·나무를 앞에서 살펴봤지요. 우산과 컵은 물체, 나무와 금속은 물체를 만드는 재료예요.'},
 {id:'S02-c',screen:'S02',title:'같은 재료끼리',prompt:'금속으로 만든 물체 두 개를 골라요.',mode:'multi',options:[{id:'clip',label:'클립'},{id:'nail',label:'못'},{id:'chopsticks',label:'젓가락'},{id:'gloves',label:'장갑'}],answer:['clip','nail'],hint:'우산 살처럼 단단하고 반짝이는 재료를 떠올려요.',hint2:'그림을 견주어 봐요. 결이 보이는 것, 말랑해 보이는 것, 단단하고 반짝이는 것으로 나눌 수 있어요.',success:'이 클립과 못은 단단하고 반짝이는 금속으로 만들었어요. 재료가 같은 물체끼리 묶어 분류할 수 있어요.'},
 {id:'S03-a',screen:'S03',title:'공정하게 비교하기',prompt:'두 재료 중 어느 쪽에 물이 잘 스며드는지 비교해요. 똑같이 맞출 조건 두 개는?',mode:'multi',options:[{id:'water',label:'떨어뜨리는 물의 양'},{id:'time',label:'떨어뜨린 뒤 기다리는 시간'},{id:'sample',label:'비교하는 재료의 종류'},{id:'result',label:'물이 스며든 정도'}],answer:['water','time'],hint:'재료는 다르게 해야 비교가 돼요. 실험 방법에서 같게 맞출 것을 찾아요.',hint2:'나무와 플라스틱을 견줄 때, 한쪽에만 물을 많이 떨어뜨리면 어떻게 될까요? 결과는 맞추는 것이 아니라 살펴보는 것이에요.',success:'시험실에서도 시료만 바꾸고 같은 물방울을 떨어뜨렸지요. 재료만 다르게 하고 물의 양과 시간은 같게 해야 공정한 비교예요.'},
 {id:'S03-b',screen:'S03',title:'성질과 실험 짝짓기',prompt:'알아보고 싶은 성질을 알맞은 실험에 연결해요.',mode:'classify',options:[{id:'transparent',label:'뒤쪽이 비쳐 보이는지'},{id:'restore',label:'눌렸다 다시 돌아오는지'},{id:'absorb',label:'물이 잘 스며드는지'}],groups:[{id:'light',label:'빛 비추기'},{id:'press',label:'누르고 놓기'},{id:'drop',label:'물방울 떨어뜨리기'}],answer:['transparent:light','restore:press','absorb:drop'],hint:'무엇을 확인하고 싶은지 먼저 생각하고, 그 모습이 드러나는 실험을 골라요.',hint2:'뒤쪽이 보이려면 무엇을 비춰야 할까요? 눌렸다 돌아오는지는 손으로 어떻게 해야 알 수 있을까요?',success:'빛 비추기로 뒤쪽이 보이는지, 누르기로 다시 돌아오는지를 직접 봤지요. 궁금한 성질에 맞는 실험을 고르면 재료를 비교할 수 있어요.'},
 {id:'S04-c',screen:'S04',title:'장화는 왜 고무일까',prompt:'비 오는 날 신는 장화를 고무로 만드는 까닭은?',mode:'choice',options:[{id:'rubber',label:'물이 스며들지 않고 잘 구부러져서'},{id:'clear',label:'빛이 잘 통과해서'},{id:'hard',label:'단단해서 구부러지지 않아서'}],answer:['rubber'],hint:'고무 시료에 물방울을 떨어뜨렸을 때와 눌렀을 때를 떠올려요.',hint2:'빛이 통과해야 하는 물건은 창이었어요. 장화는 발이 젖지 않아야 하고, 걸을 때 발목이 움직여요.',success:'고무 시료에는 물방울이 스며들지 않았고, 눌러도 원래 모습으로 돌아왔지요. 그래서 젖지 않고 잘 구부러져야 하는 장화에 고무가 알맞아요.'},
 {id:'S04-d',screen:'S04',title:'관찰창 후보 고르기',prompt:'안이 들여다보이는 관찰창 재료로 알맞은 것 두 개를 골라요.',mode:'multi',options:[{id:'glass',label:'투명 유리'},{id:'plastic',label:'투명 플라스틱'},{id:'wood',label:'나무판'},{id:'metal',label:'금속판'}],answer:['glass','plastic'],hint:'빛 비추기 실험에서 뒤쪽 그림이 보였던 시료를 떠올려요.',hint2:'빛 비추기에서 나무판 뒤의 별은 보이지 않았어요. 별이 보였던 시료는 어떤 것이었나요?',success:'빛 비추기에서 투명 유리와 투명 플라스틱 모두 뒤쪽 표시가 보였지요. 빛이 통과하는 재료라면 둘 다 관찰창이 될 수 있어요.'},
 {id:'S05-a',screen:'S05',title:'구슬을 옮겨도',prompt:'쇠구슬을 넓은 그릇으로 옮겼어요. 무엇이 달라졌나요?',mode:'choice',options:[{id:'place',label:'놓인 곳만 달라지고 모양과 크기는 그대로예요'},{id:'shape',label:'그릇 모양에 맞추어 구슬이 납작해져요'},{id:'amount',label:'넓은 그릇에 넣으면 구슬이 커져요'}],answer:['place'],hint:'나무토막을 여러 용기에 옮겼을 때 윤곽이 어땠는지 떠올려요.',hint2:'옮기기 전 점선과 옮긴 뒤의 구슬을 견주어 봐요. 동그란 모양과 크기가 점선과 달랐나요?',success:'옮긴 뒤에도 구슬이 점선 동그라미에 꼭 맞았지요. 고체는 담는 그릇이 바뀌어도 모양과 부피가 그대로예요.'},
 {id:'S05-c',screen:'S05',title:'고체와 액체 나누기',prompt:'다른 그릇에 옮기면 어떻게 될지 생각하며 카드를 두 칸에 나누어 놓아요.',mode:'classify',options:[{id:'stone',label:'돌멩이'},{id:'milk',label:'우유'},{id:'block',label:'나무토막'},{id:'juice',label:'주스'}],groups:[{id:'solid',label:'고체 · 그릇을 바꿔도 모양이 그대로'},{id:'liquid',label:'액체 · 그릇 모양을 따라 변함'}],answer:['stone:solid','milk:liquid','block:solid','juice:liquid'],hint:'다른 그릇에 옮겼을 때 모양이 그대로인지, 그릇 모양을 따라가는지 생각해요.',hint2:'우유를 컵에서 접시로 부으면 모양이 어떻게 되나요? 돌멩이를 컵에서 접시로 옮기면요?',success:'나무토막은 어느 용기에 옮겨도 점선과 같은 모양이었지요. 모양이 그대로인 돌멩이·나무토막은 고체, 그릇 모양을 따라가는 우유·주스는 액체예요.'},
 {id:'S06-a',screen:'S06',title:'물높이의 함정',prompt:'물을 길쭉한 용기에 옮기니 물높이가 높아졌어요. 처음 양과 어떻게 비교할까요?',mode:'choice',options:[{id:'return',label:'처음 컵에 다시 부어 점선과 비교해요'},{id:'high',label:'높아졌으니 양이 늘었다고 해요'},{id:'wide',label:'넓은 용기의 물이 언제나 더 많다고 해요'}],answer:['return'],hint:'물 옮기기 실험에서 처음 컵으로 되돌렸을 때 갈색 점선을 다시 떠올려요.',hint2:'길쭉한 용기에서는 물높이가 높았고 넓은 용기에서는 낮았어요. 그런데 처음 컵에 돌아오자 점선과 어땠나요?',success:'길쭉한 용기에서 높아 보였던 물도 처음 컵에 돌아오니 점선에 맞았지요. 흘리지 않았다면 물높이가 달라져도 물의 양은 같아요.'},
 {id:'S06-b',screen:'S06',title:'모래는 고체일까',prompt:'모래가 고체라는 근거 두 개를 골라요.',mode:'multi',options:[{id:'grain',label:'알갱이 하나하나는 모양이 그대로예요'},{id:'zoom',label:'더미 모양이 바뀌는 건 알갱이 자리가 바뀌어서예요'},{id:'pour',label:'부을 수 있으면 모두 액체예요'},{id:'small',label:'작은 것은 모두 액체예요'}],answer:['grain','zoom'],hint:'흐르는 더미 말고 돋보기로 본 알갱이 하나를 살펴봐요.',hint2:'모래 더미는 그릇마다 모양이 달랐어요. 그런데 돋보기로 본 알갱이 하나는 옮긴 뒤에 모양이 변했나요?',success:'돋보기로 본 모래알은 하나하나 모양이 그대로였지요. 모래 더미는 흘러내려도 알갱이 하나하나는 모양이 일정한 고체예요.'},
 {id:'S07-a',screen:'S07',title:'빈 컵의 비밀',prompt:'컵을 거꾸로 곧게 물속에 넣었어요. 컵 안의 휴지가 젖지 않은 까닭은?',mode:'choice',options:[{id:'air',label:'컵 안의 공기가 공간을 차지하고 있어서'},{id:'empty',label:'컵 속에는 아무것도 없어서'},{id:'never',label:'물은 컵 안에 절대 못 들어가서'}],answer:['air'],hint:'물이 조금 들어오고 위쪽에 남은 공간을 다시 살펴봐요.',hint2:'컵을 물속 깊이 넣어도 물은 입구 쪽에만 조금 들어왔어요. 위쪽 자리를 먼저 차지하고 있던 것이 있어요.',success:'컵을 깊이 넣어도 물은 입구 쪽에만 조금 들어오고 휴지는 말라 있었지요. 눈에 보이지 않지만 공기가 컵 안의 공간을 차지하고 있었어요.'},
 {id:'S07-c',screen:'S07',title:'공기가 있다는 증거',prompt:'공기가 공간을 차지해서 생기는 일 두 개를 골라요.',mode:'multi',options:[{id:'balloon',label:'풍선을 불면 크게 부풀어요'},{id:'bottle',label:'뚜껑을 꼭 닫은 빈 페트병은 꾹 눌러도 끝까지 찌그러지지 않아요'},{id:'ice',label:'얼음을 두면 녹아서 물이 돼요'},{id:'stone',label:'돌은 물에 넣으면 가라앉아요'}],answer:['balloon','bottle'],hint:'빈 것처럼 보이는 곳에 공기가 들어 있는 예를 찾아요.',hint2:'얼음이 녹는 것과 돌이 가라앉는 것은 공기와 상관없는 일이에요. 안에 든 공기 때문에 모양이 부풀거나 버티는 것을 찾아요.',success:'컵 속 공기가 물을 막아 휴지를 지켰지요. 풍선과 닫힌 페트병 속 공기도 그렇게 공간을 차지해요.'},
 {id:'S08-a',screen:'S08',title:'공기가 빠져나가면',prompt:'물속에서 컵의 배출구를 열면 어떤 일이 일어날까요? 차례로 놓아요.',mode:'sequence',options:[{id:'water',label:'공기가 있던 자리에 물이 들어와요'},{id:'open',label:'물속에서 컵의 배출구를 열어요'},{id:'air',label:'공기가 방울이 되어 빠져나와요'}],answer:['open','air','water'],hint:'배출구를 연 컵의 관찰 기록을 다시 봐요. 먼저 무엇이 나왔나요?',hint2:'물이 들어오려면 그 자리가 먼저 비어야 해요. 그러려면 무엇이 먼저 나가야 할까요?',success:'배출구를 열자 공기가 빠져나가고 그 자리로 물이 들어와 휴지가 젖었지요. 공기도 공간을 차지하기 때문이에요.'},
 {id:'S08-c',screen:'S08',title:'세 가지 상태 정리',prompt:'각 설명을 고체·액체·기체 칸에 놓아요.',mode:'classify',options:[{id:'fixed',label:'그릇이 바뀌어도 모양이 그대로예요'},{id:'pour',label:'그릇에 따라 모양은 바뀌지만 양은 그대로예요'},{id:'fill',label:'눈에 잘 안 보이고 그릇을 가득 채워요'}],groups:[{id:'solid',label:'고체'},{id:'liquid',label:'액체'},{id:'gas',label:'기체'}],answer:['fixed:solid','pour:liquid','fill:gas'],hint:'나무토막, 옮겨 부은 물, 컵 속 공기를 차례로 떠올려요.',hint2:'나무토막은 어느 그릇에서도 모양이 같았어요. 물은 그릇에 따라 모양이 바뀌었어요. 공기는 컵 속을 어떻게 차지했나요?',success:'나무토막은 모양이 그대로, 물은 그릇 모양을 따라가고, 공기는 컵 안 공간을 채웠지요. 고체·액체·기체는 모양과 공간을 차지하는 방식이 서로 달라요.'},
 {id:'S09-a',screen:'S09',title:'설계도 검토하기',prompt:'보관함 부품의 쓰임과 필요한 성질을 연결해요.',mode:'classify',options:[{id:'body',label:'몸체: 비로부터 내용물 보호'},{id:'window',label:'관찰창: 안쪽 들여다보기'},{id:'bumper',label:'보호대: 부딪히는 모서리'}],groups:[{id:'water',label:'물이 스며들지 않음'},{id:'light',label:'빛이 통과함'},{id:'restore',label:'눌렸다 돌아옴'}],answer:['body:water','window:light','bumper:restore'],hint:'부품마다 맡은 일이 달라요. 물방울·빛·누르기 실험 기록을 떠올려요.',hint2:'비를 맞는 곳, 안을 들여다보는 곳, 부딪히는 곳이에요. 비를 맞는 곳에 물이 스며들면 어떻게 될까요?',success:'몸체는 물이 스며들지 않는지, 관찰창은 빛이 통과하는지 시험 기록으로 확인했지요. 부품마다 맡은 일에 맞는 성질의 재료가 필요해요.'},
 {id:'S09-c',screen:'S09',title:'비옷 재료 고르기',prompt:'비 오는 날 입을 비옷을 만들려고 해요. 가장 알맞은 재료는?',mode:'choice',options:[{id:'vinyl',label:'물이 스며들지 않고 잘 접히는 비닐'},{id:'tissue',label:'물을 잘 빨아들이는 휴지'},{id:'metal',label:'단단하고 무거운 금속판'}],answer:['vinyl'],hint:'비옷이 하는 일을 먼저 생각하고, 물방울 실험 결과를 떠올려요.',hint2:'휴지는 물을 빨아들여 젖어요. 금속판은 접어서 입을 수 없어요. 비옷은 젖지 않으면서 몸을 따라 접혀야 해요.',success:'물방울 시험에서 물이 스며들지 않는 재료는 젖지 않았지요. 비옷처럼 젖지 않고 잘 접혀야 하는 물건에는 그런 재료가 알맞아요.'},
 {id:'S10-a',screen:'S10',title:'고친 뒤에는 다시 시험',prompt:'빛 시험에서 안쪽이 안 보여 관찰창 재료를 바꾸었다고 해 봐요. 이제 무엇을 해야 할까요?',mode:'choice',options:[{id:'new',label:'바꾼 보관함으로 세 가지 시험을 다시 해요'},{id:'old',label:'예전 시험 결과를 그대로 써요'},{id:'one',label:'재료를 바꿨으니 시험 없이 성공이라고 해요'}],answer:['new'],hint:'시험 결과표가 어느 설계의 결과인지 확인해요.',hint2:'예전 결과는 바꾸기 전 보관함의 결과예요. 재료를 바꾼 지금 보관함이 어떤지는 무엇으로 알 수 있을까요?',success:'고치기 전 결과표는 바꾸기 전 보관함의 결과였지요. 설계를 고치면 같은 조건으로 다시 시험해야 결과를 믿을 수 있어요.'},
 {id:'S10-c',screen:'S10',title:'자전거 설계 살펴보기',prompt:'자전거 부분에 필요한 성질을 연결해요.',mode:'classify',options:[{id:'tire',label:'바퀴 타이어'},{id:'frame',label:'자전거 몸체'},{id:'lamp',label:'전조등 덮개'}],groups:[{id:'restore',label:'눌렸다 돌아옴'},{id:'hard',label:'단단하고 튼튼함'},{id:'light',label:'빛이 통과함'}],answer:['tire:restore','frame:hard','lamp:light'],hint:'각 부분이 하는 일을 떠올려요. 덜컹거림을 받아 주는 곳은 어디일까요?',hint2:'타이어는 땅에 닿아 눌려요. 몸체는 사람 무게를 버텨요. 전조등 덮개는 불빛이 밖으로 나가야 해요.',success:'보관함에서도 보호대는 눌렸다 돌아오고 관찰창은 빛이 통과해야 했지요. 자전거도 부분마다 쓰임에 맞는 성질의 재료를 써요.'},
];
// Cards replaced in 2026-11 for standards fit. Old saves may still name them.
export const retiredChallengeIds=['S01-b','S02-b','S04-a','S04-b','S05-b','S07-b','S08-b','S09-b','S10-b'];
export const challengesFor=(screen:Screen)=>challenges.filter(c=>c.screen===screen);
// One line per wrong choice (L3, 2026-12-01): why that pick does not fit what the learner saw, as a place to look again.
const WHY:Record<string,Record<string,string>>={
 'S01-a':{color:'색이 같은 두 곳이 같은 재료인지는 색만 봐서는 알 수 없어요.',name:'이름만 적으면 어떤 재료로 만들었는지 알 수 없어요.'},
 'S01-d':{bar:'휘지 않는 막대가 유리 면에 빈틈없이 닿을 수 있을지 떠올려 봐요.'},
 'S01-e':{color:'색이 진한 것과 물기를 밀어내는 일이 어떤 관계인지 생각해 봐요.',hard:'날이 휘지 않으면 유리와 날 사이가 어떻게 될지 떠올려 봐요.'},
 'S04-c':{clear:'장화 속이 들여다보여야 하는 까닭이 있는지 생각해 봐요.',hard:'걸을 때 장화가 구부러지지 않으면 발목이 어떨지 떠올려 봐요.'},
 'S05-a':{shape:'옮긴 뒤 구슬이 점선 동그라미보다 납작해 보였는지 다시 봐요.',amount:'넓은 그릇에서 구슬이 점선보다 커졌는지 다시 봐요.'},
 'S06-a':{high:'넓은 용기에서는 물높이가 어땠는지 떠올려 봐요. 높이만 보고 양을 말해도 될까요?',wide:'넓은 용기에서 물이 낮아 보였던 것을 떠올려요. 그릇 모양만으로 양을 정할 수 있을까요?'},
 'S07-a':{empty:'컵을 넣었을 때 물이 위까지 차오르지 않았어요. 정말 아무것도 없었다면 어땠을까요?',never:'컵 입구 쪽으로 물이 조금 들어온 모습을 다시 떠올려요.'},
 'S09-c':{tissue:'휴지에 물이 닿으면 어떻게 되는지 물방울 실험을 떠올려요.',metal:'단단하고 무거운 판을 몸에 두르고 접을 수 있을지 생각해 봐요.'},
 'S10-a':{old:'예전 결과표는 어느 보관함을 시험한 것인지 확인해 봐요.',one:'재료만 바꿔 놓고 시험하지 않으면 정말 안쪽이 보이는지 어떻게 알 수 있을까요?'},
};
/** The line about the first wrong pick, or '' when nothing wrong was picked (sequence: the first step out of order). */
function missLead(c:Challenge,picked:string[]){
 const bad=c.mode==='sequence'?picked.find((x,i)=>c.answer[i]!==x):picked.find(x=>!c.answer.includes(x));
 const o=bad&&c.options.find(o=>o.id===bad.split(':')[0]);if(!o)return '';
 if(c.mode==='choice')return WHY[c.id]?.[o.id]?WHY[c.id][o.id]+' ':'';
 return `‘${o.label}’ ${c.mode==='classify'?'카드 자리를':c.mode==='sequence'?'차례를':'고른 것을'} 다시 생각해 봐요. `;
}
/** What a wrong answer gets, by how many times this question was missed (D: never the answer itself).
 * 1st: where to look again. 2nd: a clue to compare, and the wrong picks are shown. 3rd on: half is solved together.
 * `struck` = wrong choices to cross out, `given` = answers put in place for the learner.
 * `picked` = this try's answer: the 1st miss speaks to the wrong pick itself (L3), still without naming the answer. */
export function helpFor(c:Challenge,misses:number,tried:string[]=[],picked:string[]=[]):{text:string;struck:string[];given:string[]}{
 if(misses<=1)return {text:missLead(c,picked)+c.hint,struck:[],given:[]};
 if(misses===2)return {text:c.hint2,struck:[],given:[]};
 if(c.mode==='choice'){
  const wrong=c.options.map(o=>o.id).filter(id=>!c.answer.includes(id)),keep=wrong.length-Math.ceil(wrong.length/2);
  // Cross out the ones already tried first, and always leave the answer among at least two choices when there are three or more.
  const order=[...wrong.filter(id=>tried.includes(id)),...wrong.filter(id=>!tried.includes(id))];
  return {text:'함께 풀어 봐요. 아닌 보기를 지웠어요. 남은 보기에서 골라요.',struck:order.slice(0,wrong.length-keep),given:[]};
 }
 if(c.mode==='multi')return {text:'함께 풀어 봐요. 하나는 골라 두었어요. 나머지를 찾아요.',struck:[],given:c.answer.slice(0,1)};
 if(c.mode==='sequence')return {text:'함께 풀어 봐요. 첫 번째는 눌러 두었어요. 다음 차례를 이어요.',struck:[],given:c.answer.slice(0,1)};
 return {text:'함께 풀어 봐요. 절반은 놓아 두었어요. 남은 카드를 놓아요.',struck:[],given:c.answer.slice(0,Math.ceil(c.answer.length/2))};
}
export function correctChallenge(c:Challenge,answer:string[]){
 if(answer.length!==c.answer.length||new Set(answer).size!==answer.length)return false;
 return c.mode==='sequence'?answer.every((id,i)=>id===c.answer[i]):c.answer.every(id=>answer.includes(id));
}
