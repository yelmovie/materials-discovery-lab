import {normalizeMapHits} from '../map-encounters.js';
import {mapEncounterIds} from '../domain/model';
import {validDelivery,cleanDraft} from '../domain/maker';
import {activityToResume, canAccess, canFinalize, cannonJobs, freshSave, materials, experiments, screens, parts, tests, resultFor, observationId, LEGACY_RESULTS, type Save, type Design, type Observation, type TestResult} from '../domain/model';
import {challenges,correctChallenge,retiredChallengeIds} from '../domain/challenges';
import {cleanAchievement} from '../domain/achievement';
export const SAVE_KEY='material-workshop-mission.student.v1';
export const RECOVERY_KEY=`${SAVE_KEY}.recovery`;
export interface StorageLike {getItem(key:string):string|null;setItem(key:string,value:string):void;removeItem(key:string):void}
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const array=(v:unknown):v is unknown[]=>Array.isArray(v);
const num=(v:unknown)=>typeof v==='number'&&Number.isFinite(v);
const unique=(v:unknown[])=>new Set(v).size===v.length;
function assert(v:unknown):asserts v {if(!v)throw new Error('저장 데이터 형식이 맞지 않아.');}
function validateDesign(d:Design,obs:Observation[]){assert(object(d)&&typeof d.attemptId==='string'&&Number.isInteger(d.revision)&&d.revision>0&&array(d.needs)&&unique(d.needs)&&d.needs.every(p=>parts.includes(p))&&object(d.parts));for(const p of parts){const v=d.parts[p];assert(object(v)&&materials.some(m=>m.id===v.sampleId)&&array(v.observationIds)&&unique(v.observationIds)&&v.observationIds.every(id=>obs.some(o=>o.id===id&&o.sampleId===v.sampleId)));}}
function validateTests(ts:TestResult[]){assert(array(ts)&&ts.every(t=>object(t)&&tests.includes(t.testId)&&typeof t.attemptId==='string'&&Number.isInteger(t.designRevision)&&t.designRevision>0&&typeof t.pass==='boolean'&&typeof t.feedback==='string'));}
export function decodeSave(raw:string):Save {
 const parsed=JSON.parse(raw);assert(object(parsed));assert(parsed.schemaVersion===1&&parsed.contentVersion==='mvp-1');
 const s=parsed as unknown as Save;const fresh=freshSave();
 // 2026-11-21: 관찰 문장을 다듬기 전 기록은 같은 관찰의 새 문장으로 읽는다(진행은 그대로).
 if(Array.isArray(parsed.observations))for(const o of parsed.observations as {result?:unknown}[])if(o&&typeof o.result==='string'&&LEGACY_RESULTS[o.result])o.result=LEGACY_RESULTS[o.result];
 // S06 주문이 바뀌기 전의 전달 기록(2026-12-09 받침·컵, 2026-12-11 받침 위·컵 속)은 지금 기록으로 읽는다(진행은 그대로).
 {const d6=object(parsed.deliveries)&&parsed.deliveries.S06,p6=object(d6)&&object(d6.parts)?d6.parts:null;if(object(d6)&&p6&&(p6.tray==='solid'&&p6.cup==='closed'||p6.jelly==='flat'&&p6.honey==='cup'&&p6.sponge==='flat'))d6.parts={jelly:'solid',honey:'liquid',sponge:'solid'};}
 // Older MVP saves retain earned progress. New transfer tasks start unfilled.
 s.deliveries=Object.fromEntries(Object.entries(object(s.deliveries)?s.deliveries:{}).filter(([k,v])=>object(v)&&object(v.parts)&&Object.values(v.parts).every(x=>typeof x==='string')&&validDelivery(k,v.parts as Record<string,string>)&&Number.isInteger(v.attempts)&&Number(v.attempts)>0));
 // Placed but undelivered maker parts (B14). Older saves have none; unknown screens, slots or parts are dropped.
 s.makerDrafts=Object.fromEntries(Object.entries(object(s.makerDrafts)?s.makerDrafts:{}).map(([k,v])=>[k,cleanDraft(k,v)] as const).filter(([k,v])=>Object.keys(v).length>0&&!s.deliveries[k]));
 if(s.challengeResults===undefined)s.challengeResults=[];
 // Cards replaced in a content update are dropped; finished activities stay finished.
 if(array(s.challengeResults))s.challengeResults=s.challengeResults.filter(r=>!(object(r)&&retiredChallengeIds.includes(r.id as string)));
 // Do not invent a first prediction for records created before this field existed.
 if(s.initialPredictions===undefined)s.initialPredictions={};
 assert(object(s.initialPredictions)&&Object.entries(s.initialPredictions).every(([k,v])=>['S05','S06'].includes(k)&&['same','change'].includes(v))); 
 assert(array(s.challengeResults)&&unique(s.challengeResults.map(r=>r?.id))&&s.challengeResults.every(r=>{if(!object(r)||typeof r.id!=='string'||!array(r.answer)||!r.answer.every(a=>typeof a==='string'))return false;const c=challenges.find(c=>c.id===r.id);return !!c&&correctChallenge(c,r.answer as string[]);}));
 assert(s.origin==='student'&&['home','world',...screens.map(x=>x.id)].includes(s.lastRoute)&&['activity','report','core','ending','certificate'].includes(s.lastPhase));
 assert(array(s.completedScreens)&&unique(s.completedScreens)&&s.completedScreens.every(id=>screens.some(x=>x.id===id)));
 assert(s.completedScreens.every(id=>screens.find(x=>x.id===id)!.prerequisites.every(p=>s.completedScreens.includes(p as never))));
 assert(array(s.observations)&&unique(s.observations.map(o=>o?.id))&&s.observations.every(o=>object(o)&&o.origin==='student'&&experiments.includes(o.experiment)&&materials.some(m=>m.id===o.sampleId)&&o.conditionId==='standard'&&o.id===observationId(o.experiment,o.sampleId)&&o.result===resultFor(o.experiment,o.sampleId)));
 assert(array(s.evidence)&&unique(s.evidence.map(e=>e?.id))&&s.evidence.every(e=>object(e)&&/^E0[1-5]$/.test(e.id)&&e.origin==='student'&&s.completedScreens.includes(`S${String(Number(e.id.slice(1))*2).padStart(2,'0')}` as never)&&array(e.observationIds)&&e.observationIds.every(id=>s.observations.some(o=>o.id===id))));
 const c=s.checkpoints;assert(object(c));
 // 공기 물대포(2026-12-11) 전 기록: S09를 마쳤으면 조립을, S10까지 마쳤으면 세 가지 일도 마친 것으로 읽는다.
 if(c.cannonStep===undefined&&c.cannonJobs===undefined){c.cannonStep=s.completedScreens.includes('S09')?3:0;c.cannonJobs=s.completedScreens.includes('S10')?[...cannonJobs]:[];}
 assert([0,1,2,3].includes(c.cannonStep)&&array(c.cannonJobs)&&unique(c.cannonJobs)&&c.cannonJobs.every(j=>cannonJobs.includes(j))&&(c.cannonJobs.length===0||c.cannonStep===3));
 if(c.assignmentMaterials!==undefined)c.assignmentMaterials=Object.fromEntries(Object.entries(object(c.assignmentMaterials)?c.assignmentMaterials:{}).filter(([part,id])=>typeof id==='string'&&c.assignments?.includes(part)&&materials.some(m=>m.id===id&&(part==='window'?m.transparent:part==='bumper'&&m.cushioning))&&s.observations.some(o=>o.sampleId===id&&o.experiment===(part==='window'?'light_transmission':'compression_recovery'))));
 for(const k of ['inspected','matched'] as const)assert(array(c[k])&&unique(c[k])&&c[k].every(p=>['canopy','frame','handle'].includes(p)));
 assert(array(c.assignments)&&unique(c.assignments)&&c.assignments.every(x=>['window','bumper'].includes(x))&&array(c.solid)&&unique(c.solid)&&c.solid.every(x=>[0,1,2].includes(x))&&[0,1,2,3].includes(c.liquidStep));
 assert(c.sandStep===undefined||[0,1,2,3].includes(c.sandStep));
 for(const k of ['sand','inflated','airCompared'] as const)assert(typeof c[k]==='boolean');
 for(const k of ['closed','open'] as const){const t=c[k];assert(t===null||(object(t)&&t.cupId==='cup-1'&&t.depth===80&&t.orientation==='inverted'&&t.ventOpen===(k==='open')&&t.waterInside===(k==='open'?90:12)&&t.tissueWet===(k==='open')));}
 assert(object(s.predictions)&&Object.values(s.predictions).every(v=>typeof v==='string'&&v.length<500));
 validateDesign(s.design,s.observations);validateTests(s.testResults);
 assert(s.reportedRevision===null||Number.isInteger(s.reportedRevision)&&s.reportedRevision===s.design.revision);
 assert(typeof s.coreComplete==='boolean'&&typeof s.name==='string'&&s.name.length<=24);
 // Saves from before the voice switch: voices followed the effect switch, so they keep its value.
 if(object(s.settings)&&s.settings.voice===undefined)s.settings.voice=num(s.settings.sfx)&&s.settings.sfx>0;
 assert(object(s.settings)&&typeof s.settings.voice==='boolean'&&typeof s.settings.muted==='boolean'&&typeof s.settings.reducedMotion==='boolean'&&num(s.settings.bgm)&&s.settings.bgm>=0&&s.settings.bgm<=1&&num(s.settings.sfx)&&s.settings.sfx>=0&&s.settings.sfx<=1);
 assert(array(s.completionArchive));for(const r of s.completionArchive){assert(object(r)&&typeof r.id==='string'&&typeof r.name==='string'&&typeof r.date==='string'&&array(r.evidence)&&r.evidence.length===5&&r.evidence.every(e=>e.origin==='student'));validateDesign(r.design,s.observations);validateTests(r.tests);}
 s.restoration=Object.fromEntries(Object.entries(object(s.restoration)?s.restoration:{}).filter(([k,v])=>/^[0-4]$/.test(k)&&Number.isInteger(v)&&v>=0&&v<=3&&s.evidence.some(e=>e.id===`E0${Number(k)+1}`)));
 s.mapHits=normalizeMapHits(s.mapHits,mapEncounterIds.filter((_,i)=>i===5?s.coreComplete:s.evidence.some(e=>e.id===`E0${i+1}`)));
 // Added 2026-12-01 (S3). Older saves have no record: read as empty, never invented.
 s.achievement=cleanAchievement(s.achievement,s.challengeResults.map(r=>r.id));
 // Copy only the known fields. Unknown fields never round-trip into student storage.
 const clean=Object.fromEntries(Object.keys(fresh).map(k=>[k,s[k as keyof Save]])) as unknown as Save;
 if(!canFinalize(clean)||clean.reportedRevision!==clean.design.revision)clean.coreComplete=false;
 if(!canAccess(clean,clean.lastRoute,clean.lastPhase)){clean.lastPhase='activity';if(!canAccess(clean,clean.lastRoute))clean.lastRoute='world';}
 // Older saves from Home retained the observation but no longer had an activity route.
 const legacy=clean.lastPhase==='activity'&&activityToResume(clean,clean.lastRoute)||
  (clean.checkpoints.inspected.length>0&&!clean.completedScreens.includes('S01')?'S01':null);
 clean.resumeActivity=activityToResume(clean,Object.hasOwn(s,'resumeActivity')?s.resumeActivity:legacy);
 if(clean.lastPhase==='ending'){clean.lastPhase=clean.coreComplete?'certificate':'report';}
 return clean;
}
/** F14: when a record fails the strict check, keep every part that is still valid instead of starting over.
 * Starts from a fresh record and copies the stored fields back one at a time (list items one by one, in order), keeping a piece
 * only while the whole record still passes decodeSave. Nothing is invented: a finished screen whose prerequisite is missing is
 * dropped together with the screens after it. Returns null for unreadable text, another schema or a non-student record. */
export function salvageSave(raw:string):Save|null{
 let p:unknown;try{p=JSON.parse(raw);}catch{return null;}
 if(!object(p)||p.schemaVersion!==1||p.contentVersion!=='mvp-1'||p.origin!=='student')return null;
 const s=freshSave() as unknown as Record<string,unknown>;
 const ok=()=>{try{decodeSave(JSON.stringify(s));return true;}catch{return false;}};
 const keep=(k:string,v:unknown)=>{const before=s[k];s[k]=v;if(!ok())s[k]=before;};
 const keepItems=(k:string)=>{const v=p[k];if(!array(v))return;const out:unknown[]=[];s[k]=out;for(const item of v){out.push(item);if(!ok())out.pop();}};
 if(object(p.settings)){const settings={...(s.settings as object)} as Record<string,unknown>;s.settings=settings;for(const [k,v] of Object.entries(p.settings)){const before=settings[k];settings[k]=v;if(!ok())settings[k]=before;}}
 for(const k of ['name','predictions','initialPredictions','deliveries','makerDrafts','achievement'])if(k in p)keep(k,p[k]);
 if(object(p.checkpoints)){const c={...(s.checkpoints as object)} as Record<string,unknown>;s.checkpoints=c;for(const [k,v] of Object.entries(p.checkpoints)){if(!(k in c))continue;const before=c[k];c[k]=v;if(!ok())c[k]=before;}}
 for(const k of ['completedScreens','observations','evidence','challengeResults'])keepItems(k);
 if('design' in p)keep('design',p.design);
 keepItems('testResults');
 for(const k of ['reportedRevision','coreComplete'])if(k in p)keep(k,p[k]);
 keepItems('completionArchive');
 for(const k of ['restoration','mapHits','lastRoute','lastPhase','resumeActivity'])if(k in p)keep(k,p[k]);
 try{return decodeSave(JSON.stringify(s));}catch{return null;}
}
export function loadSave(storage:StorageLike):{save:Save;notice:string;blocked:boolean;expectedRaw:string|null}{
 let raw:string|null=null;
 try{raw=storage.getItem(SAVE_KEY);if(!raw)return {save:freshSave(),notice:'',blocked:false,expectedRaw:raw};const header=JSON.parse(raw);if(object(header)&&(Number(header.schemaVersion)>1||header.contentVersion!=='mvp-1'))return {save:freshSave(),notice:'다른 버전의 저장 기록이 있어. 원본을 보존했어. 새로 시작을 확인하기 전에는 이번 진행이 저장되지 않아.',blocked:true,expectedRaw:raw};let save:Save;try{save=decodeSave(raw);}catch(error){const kept=salvageSave(raw);if(!kept)throw error;
  // Keep the untouched original beside the salvaged record, exactly as a fully damaged record is kept.
  try{storage.setItem(RECOVERY_KEY,raw);}catch{return {save:kept,notice:'저장 기록 일부가 손상돼서 그 부분만 건너뛰고 이어서 할게. 원본은 그대로 두고, 이번 진행은 저장되지 않아.',blocked:true,expectedRaw:raw};}
  return {save:kept,notice:'저장 기록 일부가 손상돼서 그 부분만 건너뛰고 나머지 진행을 살렸어. 원본은 복구용으로 보관했어.',blocked:false,expectedRaw:raw};}
 return {save,notice:'',blocked:false,expectedRaw:raw};}
 catch{if(raw){try{storage.setItem(RECOVERY_KEY,raw);}catch{/* Keep the original slot if recovery cannot be written. */return {save:freshSave(),notice:'저장 기록을 읽지 못했고 복구본도 저장하지 못했어. 기존 기록을 보존하며 임시로 진행할게.',blocked:true,expectedRaw:raw};}}return {save:freshSave(),notice:raw?'손상된 저장 기록을 복구용으로 보관했어. 새 기록으로 시작할게.':'이 브라우저에서는 자동 저장을 사용할 수 없어. 창을 닫으면 이번 진행이 사라질 수 있어.',blocked:!raw,expectedRaw:raw};}
}
export function clearSave(storage:StorageLike){storage.removeItem(RECOVERY_KEY);storage.removeItem(SAVE_KEY);}
export function persist(storage:StorageLike,s:Save){if(s.origin!=='student')return false;try{const raw=JSON.stringify(s);decodeSave(raw);storage.setItem(SAVE_KEY,raw);return true;}catch{return false;}}

/** Best-effort synchronous optimistic check. Never replace a newer tab's record. */
export function persistIfUnchanged(storage:StorageLike,s:Save,expected:string|null):'saved'|'conflict'|'failed'{
 try{if(storage.getItem(SAVE_KEY)!==expected)return 'conflict';return persist(storage,s)?'saved':'failed';}catch{return 'failed';}
}
