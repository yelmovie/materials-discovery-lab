// 공기 물대포 장치 그림(2026-12-11 둘째 묶음): 관·노즐·호스·집게·물통·받침대, 탁자·물보라·바람·물웅덩이·열린 집게·반짝임, 제작소 벽.
// GPT 이미지 원본(references/generated/cannon-rig-20261211/)의 3x2 시트를 칸마다 잘라 투명 WebP로 만든다. prepare-cannon-art.cjs와 같은 방식.
// 실행: node scripts/prepare-cannon-rig-art.cjs (저장소 루트에서). 아직 없는 원본은 건너뛴다.
const sharp=require('sharp'),assert=require('assert'),fs=require('fs');
const src='references/generated/cannon-rig-20261211/',out='public/assets/generated/cannon/',FLOOR=28;
async function load(file){
 const {data,info}=await sharp(src+file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(let i=0;i<data.length;i+=4){const a=data[i+3]<=FLOOR?0:Math.min(255,Math.round((data[i+3]-FLOOR)*255/(250-FLOOR)));data[i+3]=a;if(!a)data[i]=data[i+1]=data[i+2]=0;}
 return {data,info};
}
function bbox({data,info},l,t,w,h){
 let x0=w,y0=h,x1=-1,y1=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[((t+y)*info.width+l+x)*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
 return {x0,y0,x1,y1};
}
const SHEETS={'sheet-rig.png':[['riser','nozzle','hose'],['clip','jug','stand']],'sheet-fx.png':[['table','splash','puff'],['puddle','clip-open','sparkle']]};
(async()=>{
 const sizes={};
 for(const [file,names] of Object.entries(SHEETS)){
  if(!fs.existsSync(src+file)){console.log('skip',file);continue;}
  const img=await load(file),cw=img.info.width/3,ch=img.info.height/2;
  for(let r=0;r<2;r++)for(let c=0;c<3;c++){
   if(names[r][c]==='hose')continue; // 호스는 자리에 맞춰 이어야 해서 화면에서 선으로 그린다(WaterCannon.tsx Hose)
   const b=bbox(img,c*cw,r*ch,cw,ch);assert(b.x1>b.x0,names[r][c]+' cell is empty');
   const left=Math.max(0,c*cw+b.x0-3),top=Math.max(0,r*ch+b.y0-3),box={left,top,width:Math.min(img.info.width,c*cw+b.x1+4)-left,height:Math.min(img.info.height,r*ch+b.y1+4)-top};
   const png=await sharp(img.data,{raw:img.info}).extract(box).png().toBuffer();
   const i=await sharp(png).resize(box.width>=box.height?{width:Math.min(360,box.width)}:{height:Math.min(360,box.height)}).webp({quality:88,alphaQuality:90}).toFile(out+names[r][c]+'.webp');
   sizes[names[r][c]]=[i.width,i.height];
   const {data}=await sharp(out+names[r][c]+'.webp').raw().toBuffer({resolveWithObject:true});assert(data[3]===0,names[r][c]+' has no transparent corner');
  }
 }
 if(fs.existsSync(src+'scene-wall.png')){const i=await sharp(src+'scene-wall.png').removeAlpha().resize(1280).webp({quality:80}).toFile(out+'workshop-wall.webp');sizes['workshop-wall']=[i.width,i.height,Math.round(i.size/1024)+'KB'];}
 console.log(JSON.stringify(sizes));
})();
