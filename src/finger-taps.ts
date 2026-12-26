// 2026-12-27: Android sends a click only for the first finger on the screen. With a palm or the other hand resting on the tablet, the
// finger that taps is the second one, so its short, steady tap is passed on as one ordinary click (like 11번 finger-taps.js).
const SLIP=16,TAP_MS=1000;
export function bindFingerTaps(win:Window&typeof globalThis){
 const downs=new Map<number,{target:Element;x:number;y:number;at:number;far:number}>();let passedAt=-Infinity;
 win.addEventListener('pointerdown',e=>{
  passedAt=-Infinity;
  if(e.pointerType==='touch'&&!e.isPrimary)downs.set(e.pointerId,{target:e.target as Element,x:e.clientX,y:e.clientY,at:e.timeStamp,far:0});
 },true);
 // The farthest point counts: a rub or a drag that ends where it began is not a tap.
 win.addEventListener('pointermove',e=>{const d=downs.get(e.pointerId);if(d)d.far=Math.max(d.far,Math.hypot(e.clientX-d.x,e.clientY-d.y));},true);
 win.addEventListener('pointercancel',e=>{downs.delete(e.pointerId);},true);
 win.addEventListener('pointerup',e=>{
  const d=downs.get(e.pointerId);downs.delete(e.pointerId);
  if(!d||d.far>=SLIP||e.timeStamp-d.at>TAP_MS)return;
  passedAt=e.timeStamp;
  // After every pointerup handler, as a browser click is, but before a timer they set (cards ignore the click after their own drag until then).
  win.setTimeout(()=>{
   if(d.target.isConnected&&!d.target.closest(':disabled'))d.target.dispatchEvent(new win.MouseEvent('click',{bubbles:true,cancelable:true,composed:true,view:win,detail:1,clientX:d.x,clientY:d.y}));
  },0);
 },true);
 // A browser that does click for a second finger must not count the same tap twice.
 win.addEventListener('click',e=>{
  if(!e.isTrusted||e.detail===0||e.timeStamp-passedAt>500)return;
  passedAt=-Infinity;e.preventDefault();e.stopImmediatePropagation();
 },true);
}
