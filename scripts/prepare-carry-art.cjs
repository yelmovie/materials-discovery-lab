// S06 주문 제작 그림: GPT 이미지 시트 두 장을 잘라 public/assets/generated/carry/*.webp 로 만든다(옅은 테두리 빛은 걷어낸다).
// 실행: node scripts/prepare-carry-art.cjs (저장소 루트에서)
const sharp=require('sharp');const src='references/generated/carry-20261211/',out='public/assets/generated/carry/';
async function cut(file,box,name,width){
 const cell=await sharp(src+file).extract(box).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const d=cell.data,FLOOR=28;for(let i=3;i<d.length;i+=4)d[i]=d[i]<=FLOOR?0:Math.min(255,Math.round((d[i]-FLOOR)*255/(250-FLOOR)));
 const trimmed=await sharp(d,{raw:cell.info}).trim({threshold:1}).png().toBuffer();
 const info=await sharp(trimmed).resize({width}).webp({quality:88,alphaQuality:90}).toFile(out+name+'.webp');
 console.log(name,info.width+'x'+info.height,(info.size/1024).toFixed(0)+'KB',(info.width/info.height).toFixed(3));
}
(async()=>{
 const a=await sharp(src+'sheet-a.png').metadata(),w=a.width/2,h=a.height/2;
 await cut('sheet-a.png',{left:0,top:0,width:w,height:h},'bowl-round',520);
 await cut('sheet-a.png',{left:w,top:0,width:w,height:h},'bowl-square',520);
 await cut('sheet-a.png',{left:0,top:h,width:w,height:h},'jelly',360);
 await cut('sheet-a.png',{left:w,top:h,width:w,height:h},'sponge',360);
 const b=await sharp(src+'sheet-b.png').metadata(),bw=Math.floor(b.width*.39);
 await cut('sheet-b.png',{left:0,top:0,width:bw,height:b.height},'honey-round',520);
 await cut('sheet-b.png',{left:bw,top:0,width:bw,height:b.height},'honey-square',520);
 await cut('sheet-b.png',{left:2*bw,top:0,width:b.width-2*bw,height:b.height},'honey-stream',120);
})();
