import type {Screen} from './model';

/** L1 (2026-12-01): a guess before the lab for the stages that had none, then "my guess → what I saw" once the lab is done.
 * Saved in `predictions` under `pre<Screen>` (a new key in the existing record). S05·S06·S07 keep their own prediction steps.
 * `seen` only states what every learner sees in that lab, never more than the lab shows. */
export const prePredictions:Partial<Record<Screen,{question:string;options:[string,string][];seen:string}>>={
 S01:{question:'우산은 몇 가지 재료로 만들었을까요?',options:[['one','한 가지 재료로 만들었을 것 같아'],['many','부분마다 다른 재료일 것 같아']],seen:'부분마다 생김새와 느낌이 달랐어요. 여러 재료로 만들었다는 단서예요.'},
 S02:{question:'비를 가리는 덮개에는 어떤 재료가 어울릴까요?',options:[['cloth','얇고 잘 접히는 천'],['wood','단단한 나무'],['metal','단단하고 반짝이는 금속']],seen:'덮개에는 얇고 잘 접히는 천이 어울렸어요.'},
 S03:{question:'물방울을 떨어뜨리면 어느 쪽에 물이 스며들까요?',options:[['wood','코팅하지 않은 나무'],['plastic','불투명한 플라스틱'],['both','둘 다 스며들 것 같아']],seen:'코팅하지 않은 나무에는 물이 스며들고, 불투명한 플라스틱에는 물방울로 남았어요.'},
 S04:{question:'안이 들여다보이는 관찰창에는 어떤 재료가 좋을까요?',options:[['through','빛이 통과하는 재료'],['block','빛이 통과하지 않는 단단한 재료']],seen:'빛 비추기에서 뒤쪽이 보였던 투명한 재료가 관찰창에 맞았어요.'},
 S08:{question:'물속에서 컵의 배출구를 열면 컵 속 휴지는 어떻게 될까요?',options:[['dry','그대로 마른 채일 것 같아'],['wet','물이 들어와 젖을 것 같아']],seen:'배출구로 공기가 빠져나가자 물이 들어와 휴지가 젖었어요.'},
 S09:{question:'비 오는 날 내용물을 지키려면 보관함 몸체는 어떤 재료가 좋을까요?',options:[['dry','물이 스며들지 않는 재료'],['soak','물을 잘 빨아들이는 재료']],seen:'몸체를 고를 때 물방울 시험 기록이 근거로 필요했어요. 맞는지는 다음 시험에서 확인해요.'},
 S10:{question:'빛 시험에서 보관함 안쪽이 보이려면 관찰창은 어떤 재료여야 할까요?',options:[['through','빛이 통과하는 재료'],['block','빛이 통과하지 않는 재료']],seen:'빛이 통과하는 재료로 만든 관찰창이어야 빛 시험을 통과했어요.'},
};
export const preKey=(screen:Screen)=>`pre${screen}`;
export function validPrePrediction(key:string,value:string){
 const q=prePredictions[key.slice(3) as Screen];return key.startsWith('pre')&&!!q&&q.options.some(([v])=>v===value);
}
