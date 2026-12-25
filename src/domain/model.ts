import type {Achievement} from './achievement';
import {validPrePrediction} from './prePredictions';
import {validDelivery,cleanDraft} from './maker';
import spec from '../../docs/screen-spec.json';
import {challenges,challengesFor,correctChallenge} from './challenges';

export const screens = spec.screens;
export const stages = spec.stages;
export const materials = spec.materials;
export type Screen = 'S01'|'S02'|'S03'|'S04'|'S05'|'S06'|'S07'|'S08'|'S09'|'S10';
export type Route = 'home'|'world'|Screen;
export type Phase = 'activity'|'report'|'core'|'ending'|'certificate';
export type Part = 'body'|'window'|'bumper';
export type UmbrellaPart = 'canopy'|'frame'|'handle';
export type Experiment = 'elastic_return'|'light_transmission'|'water_absorption'|'compression_recovery';
export type Test = 'rain'|'light'|'impact';
export type Origin = 'student'|'demo';
export const parts: Part[] = ['body','window','bumper'];
export const tests: Test[] = ['rain','light','impact'];
export const experiments: Experiment[] = ['elastic_return','light_transmission','water_absorption','compression_recovery'];
export const partNames = {body:'몸체',window:'관찰창',bumper:'모서리 보호대',lid:'뚜껑',handle:'손잡이',canopy:'덮개',frame:'우산살'};
export const experimentNames = {elastic_return:'당기고 놓기', light_transmission:'빛 비추기', water_absorption:'물방울 떨어뜨리기', compression_recovery:'누르고 놓기'};
export const shortNames: Record<string,string> = {wood_raw:'코팅하지 않은 나무',metal_plate:'금속',glass_clear:'투명 유리',plastic_clear:'투명 플라스틱',plastic_opaque:'불투명 플라스틱',rubber_soft:'부드러운 고무'};
export const sampleColors: Record<string,string> = {wood_raw:'#b68551',metal_plate:'#aab7c8',glass_clear:'#c6eaf3',plastic_clear:'#90d2de',plastic_opaque:'#f3c864',rubber_soft:'#e98981'};
export const npcNames=['모루','단단이','방울이','바람이','토리'];
// [부탁, 할 일, 해결하면 생기는 일]. 글은 npc-mission-N 음성과 짝이다. 글을 바꾸면 같은 목소리로 다시 녹음해 NpcDialogue REVOICED에 새 이름을 적는다.
export const missions=[
 ['비를 막는 작은 지붕을 부탁해!','먼저 우산의 천, 살, 손잡이를 살펴봐요. 알아낸 성질을 작은 지붕 만들기에 써요.','부품 조사 기록을 얻으면 재료 선반과 간판에 불이 들어와요.'],
 ['안을 볼 수 있는 보관함을 만들어 줘!','재료에 빛을 비추고 눌러 봐요. 그 결과를 보고 보관함의 창과 모서리를 골라요.','재료를 비교한 기록이 모이면 시험 장치가 다시 움직여요.'],
 ['젤리, 꿀, 스펀지를 나눠 실어 줘!','나무토막과 물을 다른 용기에 옮겨 봐요. 그 차이로 젤리, 꿀, 스펀지를 나눠요.','두 가지가 어떻게 다른지 알아내면 물이 지나가는 관을 다시 쓸 수 있어요.'],
 ['공기로 바람개비를 돌려 줘!','컵 안에서 공기가 차지하는 자리를 찾아봐요. 펌프에서 나온 공기로 날개도 돌려 봐요.','공기 관찰 기록을 모으면 펌프와 환기팬이 움직여요.'],
 ['멈춰 있던 제작소를 다시 열어 줘!','새싹은 시들고, 렌즈엔 먼지가 쌓이고, 높은 창문은 얼룩졌어요. 손이 닿지 않으니 물과 공기를 멀리 쏘는 물대포를 만들어요.','세 곳을 모두 고치면 제작소가 다시 문을 열고, 중앙 코어도 켤 수 있어요.'],
];
// 공방을 되살렸을 때 [알아낸 것, 그래서 달라진 것]. 의뢰의 셋째 줄(해결하면 생기는 일)과 짝이고, 둘을 이은 글이 npc-reward 음성이다(글을 바꾸면 다시 녹음).
export const restored=[
 ['뒤섞였던 재료 이름을 조사 기록이 바로잡아 줬어요.','재료 선반과 간판에 불이 들어왔어요!'],
 ['재료마다 다른 성질을 비교해 준 덕분이에요.','시험 장치가 다시 움직이고 공방이 환해졌어요!'],
 ['모양이 그대로인 것과 그릇 따라 바뀌는 것을 가려 줬어요.','멈췄던 관에 물이 다시 흘러요!'],
 ['보이지 않는 공기가 자리를 차지하고 물건을 미는 걸 찾아냈어요.','그 공기로 펌프와 환기팬이 다시 돌아요!'],
 ['물과 공기를 알맞게 쏴서 새싹, 렌즈, 창문을 모두 고쳤어요.','제작소가 다시 문을 열었어요!'],
];
export const evidenceNames = ['부품 재료 조사 기록','물질 성질 증거 묶음','고체·액체 비교 기록','공기 관측 기록','물대포 제작 기록'];
export const requiredComparisons: Record<Experiment,string[]> = {
  elastic_return:['rubber_soft','metal_plate'],
  light_transmission:['glass_clear','plastic_clear','wood_raw'],
  water_absorption:['wood_raw','plastic_opaque'],
  compression_recovery:['rubber_soft','metal_plate'],
};
export interface Observation {id:string; experiment:Experiment; sampleId:string; conditionId:'standard'; result:string; origin:Origin}
export interface Design {attemptId:string; revision:number; needs:Part[]; parts:Record<Part,{sampleId:string;observationIds:string[]}>}
export interface TestResult {testId:Test;attemptId:string;designRevision:number;pass:boolean;feedback:string}
export interface AirTrial {cupId:'cup-1'; depth:80;orientation:'inverted';ventOpen:boolean;waterInside:number;tissueWet:boolean}
// sfx: effect volume (0.4 = 100% in the settings, 0 = effects off). voice: character lines and narration, apart from the effects.
export interface Settings {muted:boolean;bgm:number;sfx:number;voice:boolean;reducedMotion:boolean}
/** Character voices are silent when all sound is muted or the voice switch is off. */
export const voiceOff=(s:Settings)=>s.muted||!s.voice;
export interface Evidence {id:string;origin:Origin;observationIds:string[];attemptId?:string;revision?:number}
export interface Archive {id:string;name:string;date:string;design:Design;evidence:Evidence[];tests:TestResult[]}
export const mapEncounterIds=['materials','properties','states','air','invention','core'] as const;
export interface Save {
 schemaVersion:1;contentVersion:'mvp-1';origin:Origin;lastRoute:Route;lastPhase:Phase;resumeActivity:Screen|null;
 deliveries:Record<string,{parts:Record<string,string>;attempts:number}>;
 // Parts placed on a maker bench but not delivered yet, by screen and slot (B14). Delivery clears them.
 makerDrafts:Record<string,Record<string,string>>;
 mapHits:Record<string,number>;restoration:Record<string,number>;completedScreens:Screen[];observations:Observation[];evidence:Evidence[];
 challengeResults:{id:string;answer:string[]}[];
 // Tries and help step per request, written once when it is first solved (S3). Older saves have none.
 achievement:Achievement;
 checkpoints:{assignmentMaterials?:Partial<Record<'window'|'bumper',string>>;inspected:UmbrellaPart[];matched:UmbrellaPart[];assignments:string[];solid:number[];liquidStep:number;sandStep?:number;sand:boolean;cannonStep:number;cannonJobs:CannonJob[];closed:AirTrial|null;open:AirTrial|null;inflated:boolean;airCompared:boolean};
 initialPredictions:Partial<Record<'S05'|'S06',string>>;predictions:Record<string,string>;design:Design;testResults:TestResult[];reportedRevision:number|null;coreComplete:boolean;completionArchive:Archive[];name:string;settings:Settings;
}
export function newDesign():Design {return {attemptId:crypto.randomUUID(),revision:1,needs:[],parts:{body:{sampleId:'metal_plate',observationIds:[]},window:{sampleId:'plastic_clear',observationIds:[]},bumper:{sampleId:'rubber_soft',observationIds:[]}}};}
export function freshSave(origin:Origin='student'):Save {return {schemaVersion:1,contentVersion:'mvp-1',origin,lastRoute:'home',lastPhase:'activity',resumeActivity:null,deliveries:{},makerDrafts:{},mapHits:{},restoration:{},completedScreens:[],observations:[],evidence:[],challengeResults:[],achievement:{},checkpoints:{inspected:[],matched:[],assignments:[],solid:[],liquidStep:0,sandStep:0,sand:false,cannonStep:0,cannonJobs:[],closed:null,open:null,inflated:false,airCompared:false},initialPredictions:{},predictions:{},design:newDesign(),testResults:[],reportedRevision:null,coreComplete:false,completionArchive:[],name:'',settings:{muted:false,bgm:.18,sfx:.4,voice:true,reducedMotion:false}};}
export function observationId(experiment:Experiment,sampleId:string){return `${experiment}:${sampleId}:standard`;}
// Read both earlier wording versions without losing observations or design links.
export const LEGACY_RESULTS:Record<string,string>={'눈에 띄게 늘어나지 않았어':'당겨도 늘어나지 않았어','이 힘에서는 눈에 띄게 늘어나지 않았어':'당겨도 늘어나지 않았어','빛이 잘 통과하지 않아 뒤쪽 표시가 안 보였어':'이 재료 뒤의 표시가 보이지 않았어','빛이 통과하지 않아 뒤쪽 표시가 안 보였어':'이 재료 뒤의 표시가 보이지 않았어','이 시료 뒤의 표시가 보이지 않았어':'이 재료 뒤의 표시가 보이지 않았어','물이 쉽게 스며들지 않았어':'물이 스며들지 않고 방울로 남았어','같은 힘으로 눌러도 모양이 거의 그대로였어':'같은 힘으로 눌러도 모양이 그대로였어'};
export function resultFor(experiment:Experiment,sampleId:string):string {
 const m=materials.find(x=>x.id===sampleId)!;
 switch(experiment){
 case 'elastic_return':return m.cushioning?'늘어났다가 원래 모습으로 돌아왔어':'당겨도 늘어나지 않았어';
 case 'light_transmission':return m.transparent?'빛이 통과해 뒤쪽 표시가 보였어':'이 재료 뒤의 표시가 보이지 않았어';
 case 'water_absorption':return m.waterResistant?'물이 스며들지 않고 방울로 남았어':'물이 스며들어 젖은 자리가 생겼어';
 case 'compression_recovery':return m.cushioning?'눌렸다가 놓으니 원래 모습으로 돌아왔어':'같은 힘으로 눌러도 모양이 그대로였어';
 }
}
export function makeObservation(experiment:Experiment,sampleId:string,origin:Origin):Observation {return {id:observationId(experiment,sampleId),experiment,sampleId,conditionId:'standard',result:resultFor(experiment,sampleId),origin};}
// 공기 물대포(S09·S10, 2026-12-11): 조립 세 단계(통 → 마개 → 발사)와 물대포로 하는 세 가지 일.
export type CannonJob='plant'|'window'|'lens';
export type Aim='low'|'mid'|'high';
export const cannonSteps=['container','cap','fire'] as const;
export const cannonJobs:CannonJob[]=['plant','lens','window'];
export const jobAims:Record<CannonJob,Aim>={plant:'low',lens:'mid',window:'high'};
/** What one S10 shot does: the job it finishes (null = none) and the line the learner sees. pumps = presses before firing, 1–3. */
export function shotOutcome(mode:'water'|'air',aim:Aim,pumps:number):{job:CannonJob|null;text:string}{
 if(!Number.isInteger(pumps)||pumps<1||pumps>3)return {job:null,text:'펌프를 눌러 공기를 넣어 봐.'};
 if(mode==='air')return aim==='mid'?{job:'lens',text:'후! 공기만 나가서 렌즈 먼지를 날려 보냈어.'}:{job:null,text:aim==='low'?'공기만 나가서 새싹에 물을 못 줬어. 물을 채워 봐.':'공기만 나가서 창문 얼룩을 씻지 못했어. 물을 채워 봐.'};
 if(aim==='low')return {job:'plant',text:'새싹이 물을 마시고 다시 일어났어!'};
 if(aim==='mid')return {job:null,text:'렌즈가 물에 젖었어! 렌즈 먼지는 물 없이 날려 봐.'};
 return pumps===3?{job:'window',text:'물이 창문까지 날아가 얼룩을 씻었어!'}:{job:null,text:'물이 창문까지 못 갔어. 공기를 더 넣어 봐.'};
}
/** 못 고친 한 발 뒤에 병 속을 무엇으로 바꿔야 하는지. 병 속은 맞았는데 공기가 모자랐으면 null. 렌즈(가운데)만 공기, 나머지는 물이다. */
export const shotSwap=(mode:'water'|'air',aim:Aim):'water'|'air'|null=>(aim==='mid')===(mode==='air')?null:mode==='water'?'air':'water';
export const cannonDone=(s:Save)=>s.checkpoints.cannonStep===3&&cannonJobs.every(j=>s.checkpoints.cannonJobs.includes(j));
export function canFinalize(s:Save){return s.evidence.length===5&&cannonDone(s)&&s.evidence.some(e=>e.id==='E05'&&e.attemptId===s.design.attemptId&&e.revision===s.design.revision);}
export function recovery(s:Save){return s.coreComplete?100:[0,20,40,60,80,95][s.evidence.length];}
export function comparableAir(a:AirTrial|null,b:AirTrial|null){return !!a&&!!b&&a.cupId===b.cupId&&a.depth===b.depth&&a.orientation===b.orientation&&!a.ventOpen&&b.ventOpen;}
export function airTrial(ventOpen:boolean):AirTrial{return {cupId:'cup-1',depth:80,orientation:'inverted',ventOpen,waterInside:ventOpen?90:12,tissueWet:ventOpen};}
export function transfer(volumes:number[],from:number,to:number,requested:number,capacities=[1400,1600,1200]){
 const next=[...volumes];if(from===to||!Number.isFinite(requested)||!Number.isInteger(from)||!Number.isInteger(to)||from<0||from>2||to<0||to>2)return next;
 const amount=Math.max(0,Math.min(Math.floor(requested),next[from],capacities[to]-next[to]));next[from]-=amount;next[to]+=amount;return next;
}
export function canAccess(s:Save,route:Route,phase:Phase='activity'){
 if(route!=='S10'&&phase!=='activity')return false;
 if(route==='home'||route==='world')return true;
 const target=screens.find(x=>x.id===route);if(!target)return false;
 if(!target.prerequisites.every(id=>s.completedScreens.includes(id as Screen)))return false;
 if(phase==='activity')return true;
 if(!canFinalize(s))return false;
 if(phase==='report')return true;
 if(s.reportedRevision!==s.design.revision)return false;
 if(phase==='certificate')return s.coreComplete;
 return phase==='core'||phase==='ending'&&s.coreComplete;
}
export function activityToResume(s:Save,route:unknown):Screen|null {
 const screen=screens.find(x=>x.id===route)?.id as Screen|undefined;
 return screen&&canAccess(s,screen)?screen:null;
}
// 학생이 고르는 예상과 결론: 키마다 고를 수 있는 값. S01·S09·S10 결론은 2026-12-25부터(본 것 → 그래서).
const conclusionValues:Record<string,string[]>={S05:['same','change'],S06:['same','change'],solidConclusion:['same','change'],liquidConclusion:['same','change'],sandConclusion:['solid','liquid'],umbrellaConclusion:['many','one'],cannonConclusion:['air','water'],cannonUseConclusion:['amount','water']};
export function canComplete(s:Save,id:Screen){return canCompleteInvestigation(s,id)&&challengesFor(id).every(c=>s.challengeResults.some(r=>r.id===c.id&&correctChallenge(c,r.answer)));}
export function canCompleteInvestigation(s:Save,id:Screen){const c=s.checkpoints;switch(id){
 case 'S01':return c.inspected.length===3&&s.predictions.umbrellaConclusion==='many';
 case 'S02':return c.matched.length===3;
 case 'S03':return experiments.every(e=>requiredComparisons[e].every(m=>s.observations.some(o=>o.id===observationId(e,m))));
 case 'S04':return c.assignments.length===2;
 case 'S05':return !!s.predictions.S05&&c.solid.length===3&&s.predictions.solidConclusion==='same';
 case 'S06':return !!s.predictions.S06&&c.liquidStep===3&&c.sand&&(c.sandStep===3||c.sandStep===undefined&&s.completedScreens.includes('S06'))&&s.predictions.liquidConclusion==='same'&&s.predictions.sandConclusion==='solid';
 case 'S07':return !!c.closed;
 case 'S08':return comparableAir(c.closed,c.open)&&c.airCompared&&c.inflated;
 case 'S09':return c.cannonStep===3&&s.predictions.cannonConclusion==='air';
 case 'S10':return cannonDone(s)&&s.predictions.cannonUseConclusion==='amount';
}}

export type Action =
 |{type:'deliver';screen:string;parts:Record<string,string>;attempts:number}
 |{type:'makerDraft';screen:string;parts:Record<string,string>}
 |{type:'challenge';id:string;answer:string[];misses?:number}
 |{type:'replay';id:string;misses:number}
 |{type:'navigate';route:Route;phase?:Phase}
 |{type:'inspect';part:UmbrellaPart}
 |{type:'match';part:UmbrellaPart;material:string;evidence:UmbrellaPart}
 |{type:'observe';experiment:Experiment;sampleId:string;answer:string}
 |{type:'assignment';part:'window'|'bumper';sampleId:string;property:string;observationId:string}
 |{type:'prediction';key:string;value:string}
 |{type:'solid';container:number}
 |{type:'liquid';step:number}
 |{type:'sandTransfer';step:number}|{type:'repeatSand'}|{type:'sand'}|{type:'repeatLiquid'}|{type:'air';open:boolean}|{type:'airCompare'}|{type:'inflate'}
 |{type:'cannon';step:typeof cannonSteps[number]}
 |{type:'cannonShot';mode:'water'|'air';aim:Aim;pumps:number}
 |{type:'restoreWorkshop';stage:number;step:number}
 |{type:'mapHit';id:string;hits:number}
 |{type:'complete';screen:Screen}
 |{type:'report'}|{type:'core'}|{type:'name';value:string}
 |{type:'settings';value:Partial<Settings>};
const add=<T,>(a:T[],v:T)=>a.includes(v)?a:[...a,v];
export function reduceSave(original:Save,a:Action,admin=false):Save {
 const s=structuredClone(original);const c=s.checkpoints;
 switch(a.type){
 case 'deliver':if(s.lastRoute===a.screen&&canCompleteInvestigation(s,a.screen as Screen)&&validDelivery(a.screen,a.parts)&&Number.isInteger(a.attempts)&&a.attempts>0){s.deliveries={...s.deliveries,[a.screen]:{parts:{...a.parts},attempts:a.attempts}};const {[a.screen]:_done,...rest}=s.makerDrafts??{};s.makerDrafts=rest;}break;
 case 'makerDraft':{const parts=cleanDraft(a.screen,a.parts);if(s.lastRoute===a.screen&&!s.deliveries?.[a.screen]&&Object.keys(parts).length){s.makerDrafts={...s.makerDrafts,[a.screen]:parts};}break;}
 case 'mapHit':{const i=mapEncounterIds.findIndex(id=>id===a.id);if(!admin&&s.lastRoute==='world'&&i>=0&&(i===5?s.coreComplete:s.evidence.some(e=>e.id===`E0${i+1}`))&&a.hits===(s.mapHits?.[a.id]??0)+1&&a.hits<=3){s.mapHits={...s.mapHits,[a.id]:a.hits};}break;}
 case 'restoreWorkshop':if(Number.isInteger(a.stage)&&a.stage>=0&&a.stage<5&&s.evidence.some(e=>e.id===`E0${a.stage+1}`)&&a.step===(s.restoration?.[a.stage]??0)+1&&a.step<=3){s.restoration={...s.restoration,[a.stage]:a.step};}break;
 case 'challenge':{const item=challenges.find(c=>c.id===a.id);if(item&&s.lastRoute===item.screen&&s.lastPhase==='activity'&&canCompleteInvestigation(s,item.screen)&&correctChallenge(item,a.answer)){
   const list=challengesFor(item.screen),index=list.indexOf(item);if(list.slice(0,index).every(c=>s.challengeResults.some(r=>r.id===c.id))){s.challengeResults=s.challengeResults.filter(r=>r.id!==item.id).concat({id:item.id,answer:[...a.answer]});
   const m=Number.isInteger(a.misses)&&a.misses!>=0?Math.min(a.misses!,998):0;if(!s.achievement?.[item.id])s.achievement={...s.achievement,[item.id]:{tries:m+1,hints:Math.min(m,3)}};}
 }break;}
 // A solved request played again: only the help record can improve (fewer help steps), nothing else changes.
 case 'replay':{const item=challenges.find(c=>c.id===a.id);if(item&&s.lastRoute===item.screen&&s.challengeResults.some(r=>r.id===item.id)&&Number.isInteger(a.misses)&&a.misses>=0){
   const hints=Math.min(a.misses,3),prev=s.achievement?.[item.id];if(!prev||hints<prev.hints)s.achievement={...s.achievement,[item.id]:{tries:prev?.tries??a.misses+1,hints}};}break;}
 case 'navigate':if(admin||canAccess(s,a.route,a.phase)){
  s.lastRoute=a.route;s.lastPhase=a.phase??'activity';
  if(s.lastPhase==='activity'&&a.route!=='home'&&a.route!=='world')s.resumeActivity=a.route;
  if(a.route==='world'&&s.resumeActivity&&s.completedScreens.includes(s.resumeActivity))s.resumeActivity=null;
 }break;
 case 'inspect':if(s.lastRoute==='S01')c.inspected=add(c.inspected,a.part);break;
 case 'match':if(s.lastRoute==='S02'&&c.inspected.includes(a.evidence)&&a.evidence===a.part&&a.material===({canopy:'천',frame:'금속',handle:'나무'}[a.part]))c.matched=add(c.matched,a.part);break;
 case 'observe':if(s.lastRoute==='S03'&&materials.some(m=>m.id===a.sampleId)&&a.answer===resultFor(a.experiment,a.sampleId)){const o=makeObservation(a.experiment,a.sampleId,s.origin);s.observations=s.observations.filter(x=>x.id!==o.id).concat(o);}break;
 case 'assignment':{const m=materials.find(m=>m.id===a.sampleId);const e=a.part==='window'?'light_transmission':'compression_recovery';if(s.lastRoute==='S04'&&m&&(a.part==='window'?m.transparent&&a.property==='transparent':m.cushioning&&a.property==='cushioning')&&s.observations.some(o=>o.id===a.observationId&&o.sampleId===a.sampleId&&o.experiment===e&&o.origin===s.origin)){c.assignments=add(c.assignments,a.part);c.assignmentMaterials={...c.assignmentMaterials,[a.part]:a.sampleId};}break;}
 case 'prediction':
  // A guess before a lab (L1): any listed option, changeable; it never gates progress in the domain.
  if(validPrePrediction(a.key,a.value)){s.predictions={...s.predictions,[a.key]:a.value};break;}
  if(!(conclusionValues[a.key]??[]).includes(a.value))break;
  if((a.key==='S05'||a.key==='S06')&&!s.initialPredictions[a.key]&&!s.predictions[a.key])s.initialPredictions[a.key]=a.value;
  s.predictions[a.key]=a.value;break;
 case 'solid':if(s.lastRoute==='S05'&&s.predictions.S05&&[0,1,2].includes(a.container))c.solid=add(c.solid,a.container);break;
 case 'liquid':if(s.lastRoute==='S06'&&s.predictions.S06&&a.step===c.liquidStep+1&&a.step<=3)c.liquidStep=a.step;break;
 case 'sandTransfer':if(s.lastRoute==='S06'&&c.liquidStep===3&&s.predictions.liquidConclusion==='same'&&Number.isInteger(a.step)&&a.step===(c.sandStep??0)+1&&a.step<=3){c.sandStep=a.step;c.sand=false;delete s.predictions.sandConclusion;}break;
 case 'repeatSand':if(s.lastRoute==='S06'){c.sandStep=0;c.sand=false;delete s.predictions.sandConclusion;}break;
 case 'sand':if(s.lastRoute==='S06'&&(c.sandStep===3||c.sandStep===undefined&&s.completedScreens.includes('S06')))c.sand=true;break;
 case 'repeatLiquid':if(s.lastRoute==='S06'){c.liquidStep=0;c.sandStep=0;c.sand=false;delete s.predictions.liquidConclusion;delete s.predictions.sandConclusion;}break;
 case 'air':if((!a.open&&s.lastRoute==='S07')||(a.open&&s.lastRoute==='S08'&&c.closed)){if(a.open)c.open=airTrial(true);else c.closed=airTrial(false);}break;
 case 'airCompare':if(comparableAir(c.closed,c.open))c.airCompared=true;break;
 case 'inflate':if(c.airCompared)c.inflated=true;break;
 case 'cannon':if(s.lastRoute==='S09'&&a.step===cannonSteps[c.cannonStep])c.cannonStep++;break;
 case 'cannonShot':if(s.lastRoute==='S10'&&c.cannonStep===3&&['water','air'].includes(a.mode)&&['low','mid','high'].includes(a.aim)){const job=shotOutcome(a.mode,a.aim,a.pumps).job;if(job)c.cannonJobs=add(c.cannonJobs,job);}break;
 case 'complete':if(s.lastRoute===a.screen&&canComplete(s,a.screen)){
   s.completedScreens=add(s.completedScreens,a.screen);const i=screens.findIndex(x=>x.id===a.screen);
   if(i%2===1){const id=`E0${(i+1)/2}`;s.evidence=s.evidence.filter(e=>e.id!==id).concat({id,origin:s.origin,observationIds:s.observations.map(o=>o.id),...(id==='E05'?{attemptId:s.design.attemptId,revision:s.design.revision}:{})}).sort((a,b)=>a.id.localeCompare(b.id));}
 }break;
 case 'report':if(canFinalize(s))s.reportedRevision=s.design.revision;break;
 case 'core':if(canFinalize(s)&&s.reportedRevision===s.design.revision){s.coreComplete=true;if(!s.completionArchive.some(r=>r.id===s.design.attemptId))s.completionArchive.push({id:s.design.attemptId,name:s.name.trim()||'신입 연구원',date:new Date().toISOString(),design:structuredClone(s.design),evidence:structuredClone(s.evidence),tests:[]});}break;
 case 'name':s.name=a.value.slice(0,24);if(s.coreComplete){const r=s.completionArchive.find(r=>r.id===s.design.attemptId);if(r)r.name=s.name.trim()||'신입 연구원';}break;
 case 'settings':s.settings={...s.settings,...a.value};break;
 }
 return s;
}
// 다시 실험(2026-12-22): 두 활동을 모두 끝낸 공방(stage 0~4)만 다시 실험할 수 있다.
export function canPractice(s:Save,stage:number){const ids=screens.filter(x=>x.stage===stage+1);return ids.length===2&&ids.every(x=>s.completedScreens.includes(x.id as Screen));}
/** 그 공방의 두 활동만 처음 상태로 돌린 연습용 사본. 받은 기록은 바꾸지 않고, 사본은 저장하지 않으므로 연구 기록·인증서는 그대로 남는다. */
export function practiceSave(s:Save,stage:number):Save {
 const p=structuredClone(s),ids=screens.filter(x=>x.stage===stage+1).map(x=>x.id as Screen);
 p.completedScreens=p.completedScreens.filter(id=>!ids.includes(id));
 // 새 의뢰와 주문 제작도 비워서 처음 할 때와 같은 차례(탐구 → 주문 제작 → 새 의뢰)로 다시 한다.
 p.challengeResults=p.challengeResults.filter(r=>!ids.some(id=>r.id.startsWith(id+'-')));
 for(const id of ids){delete p.deliveries[id];delete p.makerDrafts[id];delete p.predictions[id];delete p.predictions[`pre${id}`];}
 const resets:Partial<Save['checkpoints']>[]=[{inspected:[],matched:[]},{assignments:[],assignmentMaterials:undefined},{solid:[],liquidStep:0,sandStep:0,sand:false},{closed:null,open:null,inflated:false,airCompared:false},{cannonStep:0,cannonJobs:[]}];
 Object.assign(p.checkpoints,resets[stage]);
 if(stage===0)delete p.predictions.umbrellaConclusion;
 if(stage===4){delete p.predictions.cannonConclusion;delete p.predictions.cannonUseConclusion;}
 if(stage===1)p.observations=[];
 if(stage===2)for(const key of ['solidConclusion','liquidConclusion','sandConclusion'])delete p.predictions[key];
 return p;
}
export function demoSave(settings:Settings):Save {
 const s=freshSave('demo');s.settings=settings;s.lastRoute='world';s.completedScreens=screens.map(x=>x.id as Screen);
 s.observations=experiments.flatMap(e=>materials.map(m=>makeObservation(e,m.id,'demo')));
 s.checkpoints={inspected:['canopy','frame','handle'],matched:['canopy','frame','handle'],assignments:['window','bumper'],solid:[0,1,2],liquidStep:3,sandStep:3,sand:true,cannonStep:3,cannonJobs:[...cannonJobs],closed:airTrial(false),open:airTrial(true),inflated:true,airCompared:true};
 s.initialPredictions={S05:'same',S06:'same'};
 s.predictions={S05:'same',S06:'same',solidConclusion:'same',liquidConclusion:'same',sandConclusion:'solid',umbrellaConclusion:'many',cannonConclusion:'air',cannonUseConclusion:'amount'};
 s.evidence=evidenceNames.map((_,i)=>({id:`E0${i+1}`,origin:'demo',observationIds:s.observations.map(o=>o.id),...(i===4?{attemptId:s.design.attemptId,revision:s.design.revision}:{})}));s.reportedRevision=s.design.revision;return s;
}
