import type {Achievement} from './achievement';
import {validPrePrediction} from './prePredictions';
import {validDelivery,cleanDraft} from './maker';
import spec from '../../docs/screen-spec.json';
import {challenges,challengesFor,correctChallenge} from './challenges';
const hasBatchim=(w:string)=>(w.charCodeAt(w.length-1)-0xac00)%28>0;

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
export const testNames = {rain:'비 시험',light:'빛 시험',impact:'모서리 누르기 시험'};
export const shortNames: Record<string,string> = {wood_raw:'코팅하지 않은 나무',metal_plate:'금속',glass_clear:'투명 유리',plastic_clear:'투명 플라스틱',plastic_opaque:'불투명 플라스틱',rubber_soft:'부드러운 고무'};
export const sampleColors: Record<string,string> = {wood_raw:'#b68551',metal_plate:'#aab7c8',glass_clear:'#c6eaf3',plastic_clear:'#90d2de',plastic_opaque:'#f3c864',rubber_soft:'#e98981'};
export const npcNames=['모루','단단이','방울이','바람이','토리'];
// [부탁, 할 일, 해결하면 생기는 일]. 글은 npc-mission-N 음성과 짝이라 바꾸지 않는다.
export const missions=[
 ['비를 막는 작은 지붕을 부탁해!','먼저 우산의 천, 살, 손잡이를 살펴봐요. 알아낸 성질을 작은 지붕 만들기에 써요.','부품 조사 기록을 얻으면 재료 선반과 간판에 불이 들어와요.'],
 ['안을 볼 수 있는 보관함을 만들어 줘!','재료에 빛을 비추고 눌러 봐요. 그 결과를 보고 보관함의 창과 모서리를 골라요.','재료를 비교한 기록이 모이면 시험 장치가 다시 움직여요.'],
 ['흘리지 않는 운반대를 만들어 줘!','나무토막과 물을 다른 용기에 옮겨 봐요. 그 차이를 물 운반대 만들기에 써요.','고체와 액체를 비교하면 물이 지나가는 관을 다시 쓸 수 있어요.'],
 ['공기로 바람개비를 돌려 줘!','컵 안에서 공기가 차지하는 자리를 찾아봐요. 펌프에서 나온 공기로 날개도 돌려 봐요.','공기 관찰 기록을 모으면 펌프와 환기팬이 움직여요.'],
 ['관찰 기록으로 발명해요!','보관함의 몸체, 창, 모서리에 쓸 재료를 골라요. 물과 빛을 써 보고 모서리를 눌러 확인해요.','설계도와 시험 기록을 모으면 제작소와 중앙 코어를 다시 쓸 수 있어요.'],
];
export const evidenceNames = ['부품 재료 조사 기록','물질 성질 증거 묶음','고체·액체 비교 기록','공기 관측 기록','설계도와 시험 기록'];
export const requiredComparisons: Record<Experiment,string[]> = {
  elastic_return:['rubber_soft','metal_plate'],
  light_transmission:['glass_clear','plastic_clear','wood_raw'],
  water_absorption:['wood_raw','plastic_opaque'],
  compression_recovery:['rubber_soft','metal_plate'],
};
export const requiredLinks: Record<Part,Experiment[]> = {
  body:['water_absorption','compression_recovery'],window:['light_transmission'],bumper:['elastic_return','compression_recovery'],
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
 checkpoints:{assignmentMaterials?:Partial<Record<'window'|'bumper',string>>;inspected:UmbrellaPart[];matched:UmbrellaPart[];assignments:string[];solid:number[];liquidStep:number;sandStep?:number;sand:boolean;closed:AirTrial|null;open:AirTrial|null;inflated:boolean;airCompared:boolean};
 initialPredictions:Partial<Record<'S05'|'S06',string>>;predictions:Record<string,string>;design:Design;testResults:TestResult[];reportedRevision:number|null;coreComplete:boolean;completionArchive:Archive[];name:string;settings:Settings;
}
export function newDesign():Design {return {attemptId:crypto.randomUUID(),revision:1,needs:[],parts:{body:{sampleId:'metal_plate',observationIds:[]},window:{sampleId:'plastic_clear',observationIds:[]},bumper:{sampleId:'rubber_soft',observationIds:[]}}};}
export function freshSave(origin:Origin='student'):Save {return {schemaVersion:1,contentVersion:'mvp-1',origin,lastRoute:'home',lastPhase:'activity',resumeActivity:null,deliveries:{},makerDrafts:{},mapHits:{},restoration:{},completedScreens:[],observations:[],evidence:[],challengeResults:[],achievement:{},checkpoints:{inspected:[],matched:[],assignments:[],solid:[],liquidStep:0,sandStep:0,sand:false,closed:null,open:null,inflated:false,airCompared:false},initialPredictions:{},predictions:{},design:newDesign(),testResults:[],reportedRevision:null,coreComplete:false,completionArchive:[],name:'',settings:{muted:false,bgm:.18,sfx:.4,voice:true,reducedMotion:false}};}
export function observationId(experiment:Experiment,sampleId:string){return `${experiment}:${sampleId}:standard`;}
// Read both earlier wording versions without losing observations or design links.
export const LEGACY_RESULTS:Record<string,string>={'눈에 띄게 늘어나지 않았어':'당겨도 늘어나지 않았어','이 힘에서는 눈에 띄게 늘어나지 않았어':'당겨도 늘어나지 않았어','빛이 잘 통과하지 않아 뒤쪽 표시가 안 보였어':'이 시료 뒤의 표시가 보이지 않았어','빛이 통과하지 않아 뒤쪽 표시가 안 보였어':'이 시료 뒤의 표시가 보이지 않았어','물이 쉽게 스며들지 않았어':'물이 스며들지 않고 방울로 남았어','같은 힘으로 눌러도 모양이 거의 그대로였어':'같은 힘으로 눌러도 모양이 그대로였어'};
export function resultFor(experiment:Experiment,sampleId:string):string {
 const m=materials.find(x=>x.id===sampleId)!;
 switch(experiment){
 case 'elastic_return':return m.cushioning?'늘어났다가 원래 모습으로 돌아왔어':'당겨도 늘어나지 않았어';
 case 'light_transmission':return m.transparent?'빛이 통과해 뒤쪽 표시가 보였어':'이 시료 뒤의 표시가 보이지 않았어';
 case 'water_absorption':return m.waterResistant?'물이 스며들지 않고 방울로 남았어':'물이 스며들어 젖은 자리가 생겼어';
 case 'compression_recovery':return m.cushioning?'눌렸다가 놓으니 원래 모습으로 돌아왔어':'같은 힘으로 눌러도 모양이 그대로였어';
 }
}
export function makeObservation(experiment:Experiment,sampleId:string,origin:Origin):Observation {return {id:observationId(experiment,sampleId),experiment,sampleId,conditionId:'standard',result:resultFor(experiment,sampleId),origin};}
export function linkedCorrectly(s:Save,p:Part):boolean {const choice=s.design.parts[p];return requiredLinks[p].every(e=>choice.observationIds.some(id=>s.observations.some(o=>o.id===id&&o.sampleId===choice.sampleId&&o.experiment===e&&o.origin===s.origin)));}
/** The first record a placed design part still lacks (filled in place on S09/S10, or in the S03 lab): which test on which material. */
export function missingDesignEvidence(s:Save):{part:Part;experiment:Experiment;sampleId:string}|null{
 for(const part of parts){if(!s.design.needs.includes(part))continue;const sampleId=s.design.parts[part].sampleId;
  for(const experiment of requiredLinks[part])if(!s.observations.some(o=>o.sampleId===sampleId&&o.experiment===experiment&&o.origin===s.origin))return {part,experiment,sampleId};}
 return null;
}
export function designReady(s:Save){return parts.every(p=>s.design.needs.includes(p)&&linkedCorrectly(s,p));}
export function evaluateTest(s:Save,testId:Test):TestResult {
 const p:Part=testId==='rain'?'body':testId==='light'?'window':'bumper';
 const m=materials.find(x=>x.id===s.design.parts[p].sampleId)!;
 const pass=linkedCorrectly(s,p)&&(testId==='rain'?m.rigid&&m.waterResistant:testId==='light'?m.transparent:m.cushioning);
 const feedback=pass?(testId==='impact'?'이 모형에서 모서리가 눌렸다 원래 모습으로 돌아왔어.':`${partNames[p]}${hasBatchim(partNames[p])?'이':'가'} 필요한 성질을 보여 줬어!`):testId==='rain'?'몸체가 물에 젖거나 형태를 유지하지 못했어. 물방울·누르기 기록을 다시 보자.':testId==='light'?'안쪽 표시가 보이지 않아. 빛이 통과한 시료를 찾아보자.':'이 모형에서 모서리의 모양이 거의 그대로였어. 눌렀다 놓은 기록을 비교해 보자.';
 return {testId,attemptId:s.design.attemptId,designRevision:s.design.revision,pass,feedback};
}
export function currentResults(s:Save){return s.testResults.filter(t=>t.attemptId===s.design.attemptId&&t.designRevision===s.design.revision);}
export function currentPass(s:Save){return designReady(s)&&tests.every(id=>currentResults(s).some(t=>t.testId===id&&t.pass&&evaluateTest(s,id).pass));}
export function canFinalize(s:Save){return s.evidence.length===5&&currentPass(s)&&s.evidence.some(e=>e.id==='E05'&&e.attemptId===s.design.attemptId&&e.revision===s.design.revision);}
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
export function canComplete(s:Save,id:Screen){return canCompleteInvestigation(s,id)&&challengesFor(id).every(c=>s.challengeResults.some(r=>r.id===c.id&&correctChallenge(c,r.answer)));}
export function canCompleteInvestigation(s:Save,id:Screen){const c=s.checkpoints;switch(id){
 case 'S01':return c.inspected.length===3;
 case 'S02':return c.matched.length===3;
 case 'S03':return experiments.every(e=>requiredComparisons[e].every(m=>s.observations.some(o=>o.id===observationId(e,m))));
 case 'S04':return c.assignments.length===2;
 case 'S05':return !!s.predictions.S05&&c.solid.length===3&&s.predictions.solidConclusion==='same';
 case 'S06':return !!s.predictions.S06&&c.liquidStep===3&&c.sand&&(c.sandStep===3||c.sandStep===undefined&&s.completedScreens.includes('S06'))&&s.predictions.liquidConclusion==='same'&&s.predictions.sandConclusion==='solid';
 case 'S07':return !!c.closed;
 case 'S08':return comparableAir(c.closed,c.open)&&c.airCompared&&c.inflated;
 case 'S09':return designReady(s);
 case 'S10':return currentPass(s);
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
 |{type:'need';part:Part;enabled:boolean}
 |{type:'material';part:Part;sampleId:string}
 |{type:'link';part:Part;id:string;enabled:boolean}
 |{type:'test';testId:Test;revision:number;attemptId:string}
 |{type:'restoreWorkshop';stage:number;step:number}
 |{type:'mapHit';id:string;hits:number}
 |{type:'complete';screen:Screen}
 |{type:'report'}|{type:'core'}|{type:'newDesign'}|{type:'name';value:string}
 |{type:'settings';value:Partial<Settings>};
const add=<T,>(a:T[],v:T)=>a.includes(v)?a:[...a,v];
function reviseDesign(s:Save,forceNewAttempt=false){
 // A completed design already has an immutable certificate snapshot.
 if(forceNewAttempt||s.completionArchive.some(r=>r.id===s.design.attemptId)){
  s.design.attemptId=crypto.randomUUID();s.design.revision=1;s.testResults=[];
 }else s.design.revision++;
 s.reportedRevision=null;s.coreComplete=false;
}
/** Later observations fill missing evidence for placed parts, keeping every material.
 * Invalidate earlier tests once, only when a new link was actually added. */
function refreshPlacedEvidence(s:Save){
 let changed=false;
 for(const part of s.design.needs){
  const choice=s.design.parts[part];
  for(const experiment of requiredLinks[part]){
   const observation=s.observations.find(o=>o.sampleId===choice.sampleId&&o.experiment===experiment&&o.origin===s.origin);
   if(observation&&!choice.observationIds.includes(observation.id)){choice.observationIds.push(observation.id);changed=true;}
  }
 }
 if(changed)reviseDesign(s);
}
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
  if(a.route==='S09')refreshPlacedEvidence(s);
  if(s.lastPhase==='activity'&&a.route!=='home'&&a.route!=='world')s.resumeActivity=a.route;
  if(a.route==='world'&&s.resumeActivity&&s.completedScreens.includes(s.resumeActivity))s.resumeActivity=null;
 }break;
 case 'inspect':if(s.lastRoute==='S01')c.inspected=add(c.inspected,a.part);break;
 case 'match':if(s.lastRoute==='S02'&&c.inspected.includes(a.evidence)&&a.evidence===a.part&&a.material===({canopy:'천',frame:'금속',handle:'나무'}[a.part]))c.matched=add(c.matched,a.part);break;
 // 시험실(S03)에서는 어떤 재료든 기록한다. 설계(S09)·시험(S10) 화면에서는 놓은 부품에 필요한 기록만 그 자리에서 채운다.
 case 'observe':if((s.lastRoute==='S03'||(s.lastRoute==='S09'||s.lastRoute==='S10')&&s.design.needs.some(p=>s.design.parts[p].sampleId===a.sampleId&&requiredLinks[p].includes(a.experiment)))&&materials.some(m=>m.id===a.sampleId)&&a.answer===resultFor(a.experiment,a.sampleId)){const o=makeObservation(a.experiment,a.sampleId,s.origin);s.observations=s.observations.filter(x=>x.id!==o.id).concat(o);refreshPlacedEvidence(s);}break;
 case 'assignment':{const m=materials.find(m=>m.id===a.sampleId);const e=a.part==='window'?'light_transmission':'compression_recovery';if(s.lastRoute==='S04'&&m&&(a.part==='window'?m.transparent&&a.property==='transparent':m.cushioning&&a.property==='cushioning')&&s.observations.some(o=>o.id===a.observationId&&o.sampleId===a.sampleId&&o.experiment===e&&o.origin===s.origin)){c.assignments=add(c.assignments,a.part);c.assignmentMaterials={...c.assignmentMaterials,[a.part]:a.sampleId};}break;}
 case 'prediction':
  // A guess before a lab (L1): any listed option, changeable; it never gates progress in the domain.
  if(validPrePrediction(a.key,a.value)){s.predictions={...s.predictions,[a.key]:a.value};break;}
  if(!['S05','S06','solidConclusion','liquidConclusion','sandConclusion'].includes(a.key)||!(a.key==='sandConclusion'?['solid','liquid']:['same','change']).includes(a.value))break;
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
 case 'need':if(s.design.needs.includes(a.part)!==a.enabled){s.design.needs=a.enabled?add(s.design.needs,a.part):s.design.needs.filter(p=>p!==a.part);reviseDesign(s);}break;
 case 'material':if(materials.some(m=>m.id===a.sampleId)&&s.design.parts[a.part].sampleId!==a.sampleId){s.design.parts[a.part]={sampleId:a.sampleId,observationIds:[]};reviseDesign(s);}break;
 case 'link':{const p=s.design.parts[a.part];const o=s.observations.find(o=>o.id===a.id&&o.sampleId===p.sampleId&&o.origin===s.origin&&requiredLinks[a.part].includes(o.experiment));if(o&&p.observationIds.includes(a.id)!==a.enabled){p.observationIds=a.enabled?add(p.observationIds,a.id):p.observationIds.filter(id=>id!==a.id);reviseDesign(s);}break;}
 case 'test':if(s.lastRoute==='S10'&&s.lastPhase==='activity'&&designReady(s)&&a.revision===s.design.revision&&a.attemptId===s.design.attemptId){s.testResults=s.testResults.filter(t=>!(t.testId===a.testId&&t.attemptId===a.attemptId&&t.designRevision===a.revision)).concat(evaluateTest(s,a.testId));}break;
 case 'complete':if(s.lastRoute===a.screen&&canComplete(s,a.screen)){
   s.completedScreens=add(s.completedScreens,a.screen);const i=screens.findIndex(x=>x.id===a.screen);
   if(i%2===1){const id=`E0${(i+1)/2}`;s.evidence=s.evidence.filter(e=>e.id!==id).concat({id,origin:s.origin,observationIds:s.observations.map(o=>o.id),...(id==='E05'?{attemptId:s.design.attemptId,revision:s.design.revision}:{})}).sort((a,b)=>a.id.localeCompare(b.id));}
 }break;
 case 'report':if(canFinalize(s))s.reportedRevision=s.design.revision;break;
 case 'core':if(canFinalize(s)&&s.reportedRevision===s.design.revision){s.coreComplete=true;if(!s.completionArchive.some(r=>r.id===s.design.attemptId))s.completionArchive.push({id:s.design.attemptId,name:s.name.trim()||'신입 연구원',date:new Date().toISOString(),design:structuredClone(s.design),evidence:structuredClone(s.evidence),tests:structuredClone(currentResults(s))});}break;
 case 'newDesign':reviseDesign(s,true);s.lastRoute='S09';s.lastPhase='activity';s.resumeActivity='S09';break;
 case 'name':s.name=a.value.slice(0,24);if(s.coreComplete){const r=s.completionArchive.find(r=>r.id===s.design.attemptId);if(r)r.name=s.name.trim()||'신입 연구원';}break;
 case 'settings':s.settings={...s.settings,...a.value};break;
 }
 return s;
}
export function demoSave(settings:Settings):Save {
 const s=freshSave('demo');s.settings=settings;s.lastRoute='world';s.completedScreens=screens.map(x=>x.id as Screen);
 s.observations=experiments.flatMap(e=>materials.map(m=>makeObservation(e,m.id,'demo')));
 s.checkpoints={inspected:['canopy','frame','handle'],matched:['canopy','frame','handle'],assignments:['window','bumper'],solid:[0,1,2],liquidStep:3,sandStep:3,sand:true,closed:airTrial(false),open:airTrial(true),inflated:true,airCompared:true};
 s.initialPredictions={S05:'same',S06:'same'};
 s.predictions={S05:'same',S06:'same',solidConclusion:'same',liquidConclusion:'same',sandConclusion:'solid'};
 s.design.needs=[...parts];for(const p of parts)s.design.parts[p].observationIds=requiredLinks[p].map(e=>observationId(e,s.design.parts[p].sampleId));
 s.testResults=tests.map(t=>evaluateTest(s,t));s.evidence=evidenceNames.map((_,i)=>({id:`E0${i+1}`,origin:'demo',observationIds:s.observations.map(o=>o.id),...(i===4?{attemptId:s.design.attemptId,revision:s.design.revision}:{})}));s.reportedRevision=s.design.revision;return s;
}
