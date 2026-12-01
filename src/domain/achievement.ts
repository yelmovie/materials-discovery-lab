import type {Save,Screen} from './model';
import {challenges} from './challenges';

/** Per request: how many tries it took and the highest help step used (0 = none, 1 look again, 2 clue, 3 half solved together). */
export interface AchievementEntry {tries:number;hints:number}
export type Achievement=Record<string,AchievementEntry>;
export type AchievementLevel='solo'|'helped'|'done'|'trying';

// Standards text is in settingsContent.ts; `kid` says the same thing in a 3rd grader's words.
export const achievementStandards:{code:string;kid:string;screens:Screen[]}[]=[
 {code:'4과05-01',kid:'물체가 무엇으로 되어 있는지 성질을 견주어 보고 재료끼리 나눌 수 있어요.',screens:['S01','S02','S03','S04']},
 {code:'4과05-02',kid:'고체·액체·기체가 어떻게 다른지 관찰하고 견주어 볼 수 있어요.',screens:['S05','S06','S07','S08']},
 {code:'4과05-03',kid:'재료의 성질을 써서 쓸모 있는 물건을 설계할 수 있어요.',screens:['S09','S10']},
];
export const levelText:Record<AchievementLevel,string>={solo:'혼자 해냈어요',helped:'도움받아 해냈어요',done:'해냈어요',trying:'아직 도전 중'};

/** Keeps only well-formed entries for known, solved requests. A missing or broken record reads as empty (older saves). */
export function cleanAchievement(v:unknown,solved?:string[]):Achievement{
 if(!v||typeof v!=='object'||Array.isArray(v))return {};
 return Object.fromEntries(Object.entries(v as Record<string,unknown>).filter(([id,e])=>{
  if(!challenges.some(c=>c.id===id)||solved&&!solved.includes(id)||!e||typeof e!=='object')return false;const {tries,hints}=e as Record<string,unknown>;
  return Number.isInteger(tries)&&(tries as number)>=1&&(tries as number)<=999&&Number.isInteger(hints)&&(hints as number)>=0&&(hints as number)<=3;
 }).map(([id,e])=>{const {tries,hints}=e as AchievementEntry;return [id,{tries,hints}];}));
}

/** Derived, never saved. All stages done + no request needed the third help → solo; done with more help → helped;
 * done but some request has no record (finished before records existed) → done; anything unfinished → trying. */
export function achievementLevels(s:Pick<Save,'completedScreens'>&{achievement?:Achievement}){
 const rec=s.achievement??{};
 return achievementStandards.map(st=>{
  const stagesDone=st.screens.filter(x=>s.completedScreens.includes(x)).length;
  const asks=challenges.filter(c=>st.screens.includes(c.screen));
  const entries=asks.map(c=>rec[c.id]);
  const tries=entries.reduce((n,e)=>n+(e?.tries??0),0);
  const level:AchievementLevel=stagesDone<st.screens.length?'trying':entries.some(e=>!e)?'done':entries.some(e=>e!.hints>2)?'helped':'solo';
  return {...st,level,stagesDone,stages:st.screens.length,asksSolved:entries.filter(Boolean).length,asks:asks.length,tries,noHelp:entries.filter(e=>e?.hints===0).length};
 });
}
