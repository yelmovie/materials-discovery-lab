import {createContext,useContext,useReducer,useEffect,useRef,type ReactNode} from 'react';
import {freshSave,demoSave,reduceSave,practiceSave,canPractice,type Action,type Save,type Screen} from '../domain/model';
import {clearSave,loadSave,persistIfUnchanged,SAVE_KEY} from '../services/storage';
// practice: 다시 실험용 사본(2026-12-22). 시연 기록처럼 저장하지 않는다. 학생 기록(student)만 저장된다.
interface Session {student:Save;demo:Save|null;practice?:Save|null;blocked:boolean;notice:string}
type SessionAction=Action|{type:'demo';enabled:boolean}|{type:'practice';stage:number|null}|{type:'reset';storageFailed?:boolean}|{type:'saveError'}|{type:'saveConflict'};
// 끝낸 활동 안에서 답을 지우거나 바꾸는 조작. 학생 기록 대신 연습 사본에서 한다.
const rewrites=(s:Save,a:Action)=>(a.type==='repeatLiquid'||a.type==='repeatSand'||a.type==='prediction')&&s.completedScreens.includes(s.lastRoute as Screen);
export function sessionReducer(s:Session,a:SessionAction):Session {
 if(a.type==='demo')return {...s,practice:null,demo:a.enabled?demoSave(s.student.settings):null};
 if(a.type==='practice')return {...s,practice:a.stage!==null&&!s.demo&&canPractice(s.student,a.stage)?practiceSave(s.student,a.stage):null};
 if(a.type==='reset')return {...s,student:{...freshSave(),settings:s.student.settings},demo:null,practice:null,blocked:!!a.storageFailed,notice:a.storageFailed?'저장된 연구 기록을 지우지 못했어. 이 창에서는 임시로 새로 시작할게.':''};
 if(a.type==='saveConflict')return {...s,blocked:true,notice:'다른 창에서 저장 기록이 바뀌었어. 충돌을 막으려고 이 창의 자동 저장을 멈췄어. 다른 창의 기록을 이어가려면 이 창을 새로고침해 줘.'};
 if(a.type==='saveError')return {...s,notice:'자동 저장에 실패했어. 이 창에서는 계속할 수 있지만, 닫으면 최근 진행이 사라질 수 있어.'};
 if(a.type==='settings')return {...s,student:reduceSave(s.student,a),demo:s.demo?reduceSave(s.demo,a,true):null,practice:s.practice?reduceSave(s.practice,a):null};
 if(s.demo)return {...s,demo:reduceSave(s.demo,a,true)};
 // 지도·첫 화면으로 나가거나 아직 끝내지 않은 활동으로 넘어가면 다시 실험이 끝난다(새 활동은 기록에 남아야 한다). 그 이동만 학생 기록에 남는다.
 if(s.practice)return a.type==='navigate'&&!s.student.completedScreens.includes(a.route as Screen)?{...s,practice:null,student:reduceSave(s.student,a)}:{...s,practice:reduceSave(s.practice,a)};
 if(rewrites(s.student,a))return {...s,practice:reduceSave(s.student,a)};
 return {...s,student:reduceSave(s.student,a)};
}
interface Game {save:Save;student:Save;demo:boolean;practice:boolean;notice:string;dispatch:(a:SessionAction)=>void}
const Context=createContext<Game|null>(null);
export function GameProvider({children}:{children:ReactNode}){
 const expected=useRef<string|null>(null);
 const [session,dispatch]=useReducer(sessionReducer,undefined,()=>{let result;try{result=loadSave(localStorage);expected.current=result.expectedRaw;}catch{result={save:freshSave(),blocked:true,notice:'자동 저장을 사용할 수 없어. 이 창에서만 진행할 수 있어.'};}return {student:result.save,demo:null,practice:null,notice:result.notice,blocked:result.blocked};});
 const failed=useRef(false);
 useEffect(()=>{if(session.blocked)return;const result=persistIfUnchanged(localStorage,session.student,expected.current);if(result==='saved'){expected.current=JSON.stringify(session.student);}else if(result==='conflict'){dispatch({type:'saveConflict'});}else if(!failed.current){failed.current=true;dispatch({type:'saveError'});}},[session.student,session.blocked]);
 useEffect(()=>{const onStorage=(event:StorageEvent)=>{if((event.key===SAVE_KEY||event.key===null)&&event.storageArea===localStorage&&event.newValue!==expected.current)dispatch({type:'saveConflict'});};window.addEventListener('storage',onStorage);return()=>window.removeEventListener('storage',onStorage);},[]);
 function send(a:SessionAction){if(a.type==='reset'){let storageFailed=false;try{clearSave(localStorage);expected.current=null;}catch{storageFailed=true;}failed.current=false;dispatch({type:'reset',storageFailed});return;}dispatch(a);}
 return <Context.Provider value={{save:session.demo??session.practice??session.student,student:session.student,demo:!!session.demo,practice:!!session.practice,notice:session.notice,dispatch:send}}>{children}</Context.Provider>;
}
export function useGame(){const v=useContext(Context);if(!v)throw new Error('GameProvider missing');return v;}
