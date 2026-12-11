// 공기 물대포 그림: GPT 이미지 원본(references/generated/cannon-20261211/)을 잘라 투명 WebP로 만든다(옅은 테두리 빛은 걷어낸다).
// 실행: node scripts/prepare-cannon-art.cjs (저장소 루트에서). prepare-carry-art.cjs와 같은 방식.
const sharp=require('sharp'),assert=require('assert');
const src='references/generated/cannon-20261211/',out='public/assets/generated/cannon/',FLOOR=28;
async function load(file){
 const {data,info}=await sharp(src+file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(let i=0;i<data.length;i+=4){const a=data[i+3]<=FLOOR?0:Math.min(255,Math.round((data[i+3]-FLOOR)*255/(250-FLOOR)));data[i+3]=a;if(!a)data[i]=data[i+1]=data[i+2]=0;}
 return {data,info};
}
// 칸 안에서 알파가 있는 영역(칸 기준 좌표)
function bbox({data,info},l,t,w,h){
 let x0=w,y0=h,x1=-1,y1=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[((t+y)*info.width+l+x)*4+3]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
 return {x0,y0,x1,y1};
}
async function save(img,box,name,long){
 const png=await sharp(img.data,{raw:img.info}).extract(box).png().toBuffer();
 const info=await sharp(png).resize(box.width>=box.height?{width:long}:{height:long}).webp({quality:88,alphaQuality:90}).toFile(out+name+'.webp');
 console.log(name,info.width+'x'+info.height,(info.size/1024).toFixed(0)+'KB');
 return info;
}
const pad=(b,l,t,info,p=3)=>{const left=Math.max(0,l+b.x0-p),top=Math.max(0,t+b.y0-p);return {left,top,width:Math.min(info.width,l+b.x1+1+p)-left,height:Math.min(info.height,t+b.y1+1+p)-top};};
(async()=>{
 // 소품 시트 3x2: 각자 따로 다듬는다. 위 줄 병 바닥이 y=513까지 내려와 줄 경계는 560.
 const p=await load('sheet-props.png');
 const names=[['paper-box','net-bag','bottle'],['stopper-wood','stopper-tissue','stopper-rubber']],rows=[[0,560],[560,p.info.height-560]];
 for(let r=0;r<2;r++)for(let c=0;c<3;c++){if(names[r][c]==='net-bag')continue;const [t,h]=rows[r];await save(p,pad(bbox(p,c*512,t,512,h),c*512,t,p.info),names[r][c],360);}
 // 시트의 그물은 바닥이 뚫린 바구니처럼 보여 바닥이 막힌 주머니로 따로 다시 만들었다(net-bag.png).
 const n=await load('net-bag.png');await save(n,pad(bbox(n,0,0,n.info.width,n.info.height),0,0,n.info),'net-bag',360);
 // 전후 시트 3x2: 위(전)·아래(후)가 512px 간격으로 같은 자리라 두 칸의 합친 영역으로 똑같이 잘라 위치·크기를 맞춘다.
 const g=await load('sheet-targets.png');
 for(const [c,name] of [[0,'plant'],[1,'window'],[2,'microscope']]){
  const a=bbox(g,c*512,0,512,512),b=bbox(g,c*512,512,512,512),u={x0:Math.min(a.x0,b.x0),y0:Math.min(a.y0,b.y0),x1:Math.max(a.x1,b.x1),y1:Math.max(a.y1,b.y1)};
  const before=pad(u,c*512,0,g.info),after=pad(u,c*512,512,g.info);
  assert(before.width===after.width&&before.height===after.height,name+' pair box differs');
  const [x,y]=name==='plant'?['dry','fresh']:['dusty','clean'];
  const i1=await save(g,before,name+'-'+x,400),i2=await save(g,after,name+'-'+y,400);
  assert(i1.width===i2.width&&i1.height===i2.height,name+' pair size differs');
 }
 // 완성된 물대포 한 장
 const w=await load('water-cannon.png');await save(w,pad(bbox(w,0,0,w.info.width,w.info.height),0,0,w.info),'water-cannon',520);
 // 의뢰 5 그림: 기존과 같은 480x312 투명 캔버스 안에 맞춘다.
 const q=await load('quest-5b.png'),qb=pad(bbox(q,0,0,q.info.width,q.info.height),0,0,q.info);
 const qi=await sharp(await sharp(q.data,{raw:q.info}).extract(qb).png().toBuffer()).resize(480,312,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).webp({quality:88,alphaQuality:90}).toFile('public/assets/generated/quests/quest-5.webp');
 console.log('quest-5',qi.width+'x'+qi.height,(qi.size/1024).toFixed(0)+'KB');
 // 성취 카드 5(불투명 640x960)와 썸네일(96x144, 다른 썸네일처럼 추가 흐림 없이 줄여 WebP 80)
 const card=await sharp(src+'card-5.png').resize(640,960).removeAlpha().png().toBuffer();
 const ci=await sharp(card).webp({quality:85}).toFile('public/assets/reward-cards/card-5-invention.webp');
 const ti=await sharp(card).resize(96,144).webp({quality:80}).toFile('public/assets/reward-cards/thumb-5-invention.webp');
 console.log('card-5',ci.width+'x'+ci.height,(ci.size/1024).toFixed(0)+'KB','thumb-5',ti.width+'x'+ti.height,(ti.size/1024).toFixed(1)+'KB');
 // 확인: 투명 그림은 모서리가 비어 있고, 카드는 크기가 맞고 불투명
 for(const f of ['paper-box','net-bag','bottle','stopper-wood','stopper-tissue','stopper-rubber','plant-dry','plant-fresh','window-dusty','window-clean','microscope-dusty','microscope-clean','water-cannon'].map(n=>out+n+'.webp').concat('public/assets/generated/quests/quest-5.webp')){
  const {data,info}=await sharp(f).raw().toBuffer({resolveWithObject:true});
  assert(info.channels===4&&data[3]===0,f+' has no transparent corner');
 }
 const cm=await sharp('public/assets/reward-cards/card-5-invention.webp').metadata();
 assert(cm.width===640&&cm.height===960&&!cm.hasAlpha,'card size/alpha');
 console.log('checks ok');
})();
