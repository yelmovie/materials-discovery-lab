import {expect,it,vi} from 'vitest';
import {bindFingerTaps} from '../src/finger-taps';

type Handler=(e:Record<string,unknown>)=>void;
it('손바닥을 댄 채 누른 둘째 손가락은 한 번만 눌리고, 쉬는 손·끌기·끊김은 누름이 아니다',()=>{
 vi.useFakeTimers();
 try{
  const on:Record<string,Handler[]>={},late:Record<string,Handler[]>={},win={addEventListener:(type:string,fn:Handler,capture?:boolean)=>{if(capture)(on[type]??=[]).push(fn);else (late[type]??=[]).push(fn);},setTimeout:(fn:()=>void)=>setTimeout(fn,0),MouseEvent:class{constructor(_:string,init:object){Object.assign(this,init);}}};
  const fire=(type:string,e:object)=>{const event={detail:1,timeStamp:0,stopped:false,preventDefault(){},stopImmediatePropagation(){this.stopped=true;},...e};on[type].forEach(fn=>fn(event));return event;};
  let clicks=0,disabled=false;const target={isConnected:true,closest:()=>disabled?target:null,dispatchEvent(){clicks++;}};
  bindFingerTaps(win as never);
  const press=({first=false,path=[0],ms=80,end='pointerup'})=>{
   clicks=0;const finger={pointerId:2,pointerType:'touch',isPrimary:first,target,clientY:10};
   fire('pointerdown',{...finger,clientX:10,timeStamp:1000});for(const x of path)fire('pointermove',{...finger,clientX:10+x});
   fire(end,{...finger,clientX:10+path.at(-1)!,timeStamp:1000+ms});const during=clicks;vi.runAllTimers();expect(during,'카드가 제 끌기를 끝낸 뒤에 눌린다').toBe(0);return clicks;
  };
  expect(press({first:true}),'첫 손가락은 브라우저가 스스로 누른다').toBe(0);
  expect(press({})).toBe(1);
  expect(press({path:[12]})).toBe(1);
  expect(fire('click',{isTrusted:true,timeStamp:1090}).stopped,'같은 누름에 뒤따르는 브라우저 click은 버린다').toBe(true);
  expect(fire('click',{isTrusted:true,timeStamp:1100}).stopped).toBe(false);
  press({});expect(fire('click',{isTrusted:true,detail:0,timeStamp:1090}).stopped,'Enter는 그대로').toBe(false);
  expect(press({path:[60,0]}),'문지르고 제자리로 온 손').toBe(0);
  expect(press({ms:1300})).toBe(0);
  expect(press({end:'pointercancel'})).toBe(0);
  disabled=true;expect(press({})).toBe(0);
  expect(late,'모두 캡처 단계: 끌기판이 pointerup에서 건 타이머보다 먼저 눌려야 한다').toEqual({});
 }finally{vi.useRealTimers();}
});
