import type {Screen} from './model';

/** L1 (2026-12-01): a guess before the lab for the stages that had none, then "my guess → what I saw" once the lab is done.
 * Saved in `predictions` under `pre<Screen>` (a new key in the existing record). S05·S06·S07 keep their own prediction steps.
 * `seen` only states what every learner sees in that lab, never more than the lab shows. */
export const prePredictions:Partial<Record<Screen,{question:string;options:[string,string][];seen:string}>>={
 S01:{question:'우산은 몇 가지 재료로 만들었을까요?',options:[['one','한 가지 재료일 것 같아'],['many','부분마다 다를 것 같아']],seen:'부분마다 달랐어요.'},
 S02:{question:'비를 가리는 덮개에는 어떤 재료가 어울릴까요?',options:[['cloth','얇고 잘 접히는 천'],['wood','단단한 나무'],['metal','단단하고 반짝이는 금속']],seen:'덮개엔 천이 어울렸어요.'},
 S03:{question:'물방울을 떨어뜨리면 어느 쪽에 물이 스며들까요?',options:[['wood','코팅하지 않은 나무'],['plastic','불투명한 플라스틱'],['both','둘 다 스며들 것 같아']],seen:'나무엔 스며들고, 플라스틱엔 방울로 남았어요.'},
 S04:{question:'안이 들여다보이는 관찰창에는 어떤 재료가 좋을까요?',options:[['block','빛이 안 통하는 단단한 재료'],['through','빛이 통하는 재료']],seen:'투명한 재료가 맞았어요.'},
 S08:{question:'물속에서 컵을 살짝 기울이면 휴지는 어떻게 될까요?',options:[['dry','마른 채일 것 같아'],['wet','젖을 것 같아']],seen:'공기가 빠지고 물이 들어와 휴지가 젖었어요.'},
 S09:{question:'병에 공기를 넣으면 물은 어떻게 될까요?',options:[['out','물이 밀려 나가요'],['stay','물은 그대로 있어요']],seen:'물이 밀려 나갔어요.'},
 S10:{question:'높은 창문까지 물을 보내려면 어떻게 할까요?',options:[['more','공기를 더 많이 넣어요'],['less','공기를 조금만 넣어요']],seen:'공기를 더 넣으니 물이 더 멀리 갔어요.'},
};
export const preKey=(screen:Screen)=>`pre${screen}`;
export function validPrePrediction(key:string,value:string){
 const q=prePredictions[key.slice(3) as Screen];return key.startsWith('pre')&&!!q&&q.options.some(([v])=>v===value);
}
