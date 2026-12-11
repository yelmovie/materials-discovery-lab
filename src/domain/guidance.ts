import {keyConcepts} from './concepts';
import {canComplete,canCompleteInvestigation,experiments,requiredComparisons,observationId,experimentNames,partNames,cannonJobs,type Save,type Screen,type UmbrellaPart} from './model';

/** Hints point to evidence. The explanation is available after the learner's decisions. */
export function guidance(s:Save,id:Screen):[string,string,string]{
 const concept=keyConcepts[id];
 if(canComplete(s,id))return ['완료 버튼을 눌러 개념을 정리해 봐요.',concept.takeaway,concept.question];
 if(canCompleteInvestigation(s,id))return ['이제 다음 활동에서 발견을 써 봐요.','문제에서 무엇을 알아내야 하는지 먼저 읽어 봐요.','생각이 막히면 탐구로 돌아가 비교했던 장면을 다시 봐요.'];
 switch(id){
  case 'S01':{
   const missing=(['canopy','frame','handle'] as UmbrellaPart[]).find(p=>!s.checkpoints.inspected.includes(p))??'canopy';
   return [`그림에서 「${partNames[missing]}」 번호를 눌러요.`,'그림의 번호를 눌러 부품을 하나씩 살펴봐요.',concept.observe];
  }
  case 'S02':return ['재료 카드를 고른 뒤 놓을 부품을 눌러요.','카드를 끌어 같은 자리에 놓아도 돼요.',concept.observe];
  case 'S03':{
   const experiment=experiments.find(e=>requiredComparisons[e].some(m=>!s.observations.some(o=>o.id===observationId(e,m))));
   return [experiment?`「${experimentNames[experiment]}」에서 아직 기록하지 않은 재료를 살펴봐요.`:concept.goal,'같은 도구로 서로 다른 재료를 비교해요.',concept.observe];
  }
  case 'S04':return ['재료를 고르고 관찰창이나 보호대 자리를 눌러요.','그 부품이 해야 할 일을 먼저 생각해 봐요.',concept.observe];
  case 'S05':return [!s.predictions.S05?'옮기기 전후의 토막 모양과 크기를 비교해요.':s.checkpoints.solid.length<3?'아직 안 가 본 용기를 눌러 토막을 옮겨요.':'옮기기 전후의 토막 모양과 크기를 비교해요.','토막을 끌거나 용기를 눌러 옮길 수 있어요.',concept.observe];
  case 'S06':{
   const c=s.checkpoints;
   if(s.predictions.liquidConclusion==='same'&&c.liquidStep===3){
    if(c.sand&&(c.sandStep===3||c.sandStep===undefined&&s.completedScreens.includes('S06')))return ['확대한 모래알의 모양을 비교해 봐요.','용기가 바뀌면 알갱이 하나의 모양도 바뀌었나요?','더미 전체와 알갱이 하나를 따로 살펴봐요.'];
    if(c.sandStep===3)return ['모래가 처음 컵에 돌아오면 모래알이 확대돼요.','더미에서 알갱이 하나를 골라 살펴봐요.','옮기기 전후에 알갱이 하나의 모양이 달라졌는지 확인해요.'];
    return [c.sandStep?'「계속 붓기」를 누르면 남은 용기로 옮겨요.':'「모래 붓기 시작」을 누르면 세 용기로 차례로 옮겨요.','모래가 떨어져 쌓일 때 더미의 모양을 살펴봐요.','모래를 처음 컵으로 돌려보낸 다음 알갱이를 확대해 봐요.'];
   }
   return [!s.predictions.S06?'먼저 물의 모양과 양을 예상해요.':c.liquidStep<3?'「물 붓기」를 누르면 세 용기로 차례로 옮겨요.':'처음 컵에 돌아온 물을 눈금과 비교해요.','물이 옮겨 갈 때마다 모양과 눈금을 함께 봐요.',concept.observe];
  }
  case 'S07':return ['마른 휴지를 확인하고 컵을 물속에 넣어요.','컵 안쪽 위의 휴지와 물이 올라온 높이를 견주어 봐요.',concept.observe];
  case 'S08':return [!s.checkpoints.open?'컵을 살짝 기울이고 컵 안을 살펴봐요.':!s.checkpoints.airCompared?'곧게 넣은 컵과 기울인 컵에서 달라진 것을 비교해요.':'펌프를 세 번 눌러 주머니를 관찰해요.','같은 컵을 같은 깊이로 넣었어요. 이번에는 컵만 살짝 기울였어요.',concept.observe];
  case 'S09':{
   const step=s.checkpoints.cannonStep;
   return [step===0?'통 후보를 받침대에 올리고 물을 부어 봐요.':step===1?'마개 후보로 병을 막고 펌프를 한 번 눌러 봐요.':step===2?'펌프를 세 번 눌러 물을 쏴 봐요.':concept.takeaway,'틀린 후보도 써 보면 왜 안 되는지 보여요.',concept.observe];
  }
  case 'S10':{
   const left=cannonJobs.filter(j=>!s.checkpoints.cannonJobs.includes(j)).length;
   return [left?`남은 곳 ${left}개. 고칠 곳을 누르고, 펌프를 누른 뒤 쏴 봐요.`:concept.takeaway,'높이 보내려면 공기를 더 넣어요. 젖으면 안 되는 곳은 물을 빼요.',concept.observe];
  }
 }
}
