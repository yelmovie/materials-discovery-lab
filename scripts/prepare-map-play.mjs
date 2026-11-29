// Cuts the generated sprite sheets (transparent PNG) into single webp sprites for the map play layer.
// node scripts/prepare-map-play.mjs <art folder>   — sheets: medals, badges, abilities, barframe, props1, props2, album, ornament
import sharp from 'sharp';
import {existsSync,mkdirSync} from 'node:fs';
const src=process.argv[2]||'.tmp/map-upgrade-20261130/art',out='public/assets/map-play/';
mkdirSync(out,{recursive:true});
const sheets={
 medals:{cols:3,names:['medal-place','medal-core','medal-foe','medal-chest','medal-rest','medal-blank'],size:200},
 badges:{cols:3,names:['badge-check','badge-lock','gem','bead','sparkle','rays'],size:128},
 abilities:{cols:3,names:['ability-umbrella','ability-glass','ability-water','ability-air','ability-rubber','ability-empty'],size:160},
 barframe:{cols:1,names:['bar'],size:900},
 props1:{cols:3,names:['prop-umbrella','prop-wood','prop-glass','prop-rubber','prop-pouch-flat','prop-pouch-full'],size:260},
 props2:{cols:2,names:['prop-basin-full','prop-basin-empty','prop-jar-empty','prop-jar-full'],size:260},
 album:{cols:1,names:['album'],size:1400},
 ornament:{cols:2,names:['trophy','ribbon'],size:400,runs:true},
};
for(const [sheet,{cols,names,size,runs}] of Object.entries(sheets)){
 const file=`${src}/${sheet}.png`;if(!existsSync(file)){console.log('missing',sheet);continue;}
 const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true}),{width,height}=info,rows=Math.ceil(names.length/cols);
 const clear=data.reduce((n,_,i)=>i%4===3&&data[i]<16?n+1:n,0)/(width*height);
 if(clear<.15){console.log('NOT TRANSPARENT',sheet,clear.toFixed(2));continue;}
 if(runs){
  // Items of very different widths in one row: cut at the empty columns between them instead of an even grid.
  const filled=x=>{for(let y=0;y<height;y++)if(data[(y*width+x)*4+3]>24)return true;return false;},spans=[];
  for(let x=0,start=-1,gap=0;x<=width;x++){const on=x<width&&filled(x);if(on){if(start<0)start=x;gap=0;}else if(start>=0&&(++gap>24||x===width)){spans.push([start,x-gap]);start=-1;}}
  const kept=spans.sort((a,b)=>b[1]-b[0]-(a[1]-a[0])).slice(0,names.length).sort((a,b)=>a[0]-b[0]);
  for(const [i,[l,r]] of kept.entries()){
   let t=height,b=-1;for(let y=0;y<height;y++)for(let x=l;x<=r;x++)if(data[(y*width+x)*4+3]>24){if(y<t)t=y;if(y>b)b=y;}
   await sharp(file).extract({left:l,top:t,width:r-l+1,height:b-t+1}).resize(size,size,{fit:'inside',withoutEnlargement:true}).webp({quality:88,alphaQuality:95}).toFile(out+names[i]+'.webp');
   console.log(names[i],r-l+1,b-t+1);
  }
  continue;
 }
 for(const [i,name] of names.entries()){
  // Each cell is trimmed to its own opaque pixels, so uneven spacing in the sheet does not matter.
  const x0=Math.floor(i%cols*width/cols),y0=Math.floor(Math.floor(i/cols)*height/rows),w=Math.floor(width/cols),h=Math.floor(height/rows);
  let l=w,t=h,r=-1,b=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[((y0+y)*width+x0+x)*4+3]>24){if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y;}
  if(r<0){console.log('EMPTY',name);continue;}
  const touching=l===0&&i%cols>0||r===w-1&&i%cols<cols-1||t===0&&i>=cols||b===h-1&&i<names.length-cols;
  await sharp(file).extract({left:x0+l,top:y0+t,width:r-l+1,height:b-t+1}).resize(size,size,{fit:'inside',withoutEnlargement:true}).webp({quality:88,alphaQuality:95}).toFile(out+name+'.webp');
  console.log(name,r-l+1,b-t+1,touching?'TOUCHES CELL EDGE':'');
 }
}
