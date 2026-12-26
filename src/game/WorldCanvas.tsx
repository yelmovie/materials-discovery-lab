import {useEffect,useRef} from 'react';
import {mountMapEncounters,type MapReaction} from '../map-encounters.js';
import {mapVillainStages} from '../domain/map-villain-content';
import {playSound,playMove,playOpen,type MapSound} from '../services/audio';
import {playTurnLine,dropTurnLine,lineSpeaking} from '../services/lineVoice';
import {voiceFor} from '../domain/voiceLines';
import {rewardCardDue,rewardSetCelebrated} from '../reward-card-set';
// Wood, metal and a heavy thump for the three hits, so the attack sounds like the materials unit.
const mapTones:Record<'swing'|'exit'|'contact'|'appear'|'victory',MapSound>={swing:'map-swing',exit:'map-exit',contact:'map-bump',appear:'map-appear',victory:'map-victory'};

import Phaser from 'phaser';
import {drawWorkshopChange} from './workshop-change';
import {MAP_WIDTH,MAP_HEIGHT,worldDestinations,worldLights,roadNodes,roadEdges,roadRoute,routeBetween,walkRoad,doorAt,pathLength,pointAlong,type MapDirection,type MapPoint} from '../domain/worldMap';
import {mapScene,type MapNodeView} from '../map-scene';
export const destinations=worldDestinations;
interface Props {clearStage?:string|null;encounterIds:string[];mapHits:Record<string,number>;onMapHit:(id:string,hits:number)=>void;target:number|null;nextStage:number;recovered:number;coreComplete:boolean;reduced:boolean;direction?:MapDirection|null;paused?:boolean;overview?:boolean;hand?:boolean;reveal?:number|null;onMoveStart?:()=>void;onLeave?:()=>void;onFollow?:()=>void;onSelect:(i:number)=>void;onArrive:(i:number)=>void;onCamera?:(x:number,y:number,zoom:number,friend:MapPoint)=>void;onPan?:()=>void;onRevealEnd?:()=>void;onReady?:()=>void;onFailure?:()=>void;walkTo?:{x:number;y:number;id:number}|null;onWalkEnd?:(id:number)=>void}
// Zoom past "cover" so the map always fills the screen and shows a close, walkable area like the sibling games.
const ZOOM_OVER_COVER=1.45,DRAG_THRESHOLD=10,WALK_SPEED=250,ROUTE_SPEED=340,FOLLOW_GAP=52;
const DUSK=.42,DUSK_SCALE=.25,REVEAL_LIGHT=1200,REVEAL_TRAVEL=1500,REVEAL_END=3000;
// One footstep every STEP ms while the researcher really moves. The restored-workshop cue waits OPEN_CUE ms, so it follows the button click that led here.
const STEP=300,OPEN_CUE=250;
const VECTORS:Record<MapDirection,MapPoint>={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
// Frames come from scripts/prepare-walk-sprites.mjs: <direction>-<1..4>.webp on one shared canvas per character.
const WALKERS={researcher:{height:96},companion:{height:78}} as const;
const OUTLINE_PAD=5;
// Play-layer art (public/assets/map-play): medals the walker stands on, their badges, the golden path beads and effect pieces.
// width is the drawn width in map pixels; oy puts the medal's disc (not its icon) on the node.
const NODE_ART:Record<MapNodeView['kind'],{key:string;width:number;oy:number}>={place:{key:'medal-place',width:80,oy:.62},core:{key:'medal-core',width:84,oy:.68},foe:{key:'medal-foe',width:62,oy:.65},chest:{key:'medal-chest',width:72,oy:.62},rest:{key:'medal-rest',width:70,oy:.62},gem:{key:'gem',width:38,oy:1.1},trophy:{key:'trophy',width:56,oy:.97}};
const PLAY_ART=['medal-place','medal-core','medal-foe','medal-chest','medal-rest','badge-check','badge-lock','gem','bead','sparkle','rays','trophy','prop-rubber'];
const BEAD_GAP=22;
interface NodeSprite {view:MapNodeView;medal:Phaser.GameObjects.Image;badge?:Phaser.GameObjects.Image;glow?:Phaser.GameObjects.Image;scale:number;phase:number}
function outlineActor(texture:Phaser.Textures.TextureManager,key:string){
 const outlined=key+'-map-outline';
 if(texture.exists(outlined))return outlined;
 const source=texture.get(key).getSourceImage() as HTMLImageElement;
 const frame=document.createElement('canvas'),mask=document.createElement('canvas');
 frame.width=mask.width=source.width+OUTLINE_PAD*2;frame.height=mask.height=source.height+OUTLINE_PAD*2;
 const ctx=frame.getContext('2d'),silhouette=mask.getContext('2d');
 if(!ctx||!silhouette)return key;
 silhouette.drawImage(source,OUTLINE_PAD,OUTLINE_PAD);silhouette.globalCompositeOperation='source-in';
 silhouette.fillStyle='#fff4d2';silhouette.fillRect(0,0,mask.width,mask.height);
 for(let i=0;i<8;i++){const angle=i*Math.PI/4;ctx.drawImage(mask,Math.cos(angle)*4,Math.sin(angle)*4);}
 ctx.drawImage(source,OUTLINE_PAD,OUTLINE_PAD);texture.addCanvas(outlined,frame);
 return outlined;
}
const WALK_DIRECTIONS:MapDirection[]=['down','left','right','up'];
const walkKey=(name:keyof typeof WALKERS,direction:MapDirection,frame:number)=>`${name}-${direction}-${frame}`;
const facingFor=(dx:number,dy:number,current:MapDirection):MapDirection=>Math.hypot(dx,dy)<.3?current:Math.abs(dx)>Math.abs(dy)*.8?(dx<0?'left':'right'):dy<0?'up':'down';
const buildingCenter=(i:number)=>({x:worldDestinations[i].x,y:worldDestinations[i].y-(i===5?140:120)});
// Survives remounts: coming back from a workshop puts the researcher where they left, not at the plaza.
let lastSpot:MapPoint|null=null;

export default function WorldCanvas(props:Props){
 const host=useRef<HTMLDivElement>(null),live=useRef(props);live.current=props;
 useEffect(()=>{if(!host.current)return;
  const element=host.current;
  // The world route owns a fresh map mount after each workshop completion.
  let encounters:ReturnType<typeof mountMapEncounters>|null=null;
  class WorldScene extends Phaser.Scene {
   avatar!:Phaser.GameObjects.Image;friend!:Phaser.GameObjects.Image;shadow!:Phaser.GameObjects.Ellipse;friendShadow!:Phaser.GameObjects.Ellipse;
   overlay!:Phaser.GameObjects.Graphics;orb!:Phaser.GameObjects.Image;duskImage!:Phaser.GameObjects.Image;dusk!:Phaser.Textures.CanvasTexture;duskBase=document.createElement('canvas');duskKey='';duskSpot='';
   pos:MapPoint={...roadNodes.spawn};friendPos:MapPoint={...roadNodes.spawn};trail:MapPoint[]=[];path:MapPoint[]=[];
   lastTarget:number|null=null;doorPath=false;doorLatch=-1;announced=-1;manualOn=false;keys=new Set<string>();elapsed=0;dustAt=0;stepAt=0;facing:MapDirection='down';friendFacing:MapDirection='down';
   drag:{id:number;x:number;y:number;center:MapPoint;moved:boolean}|null=null;center:MapPoint={...roadNodes.spawn};cameraReady=false;lastCamera='';
   freeCenter:MapPoint|null=null;freeZoom=1;handWas=false;panHand=false;handSeen=false;pinch:{gap:number;ratio:number;point:MapPoint}|null=null;
   fingers=new Map<number,MapPoint>();
   glows:{image:Phaser.GameObjects.Image;stage:number;phase:number}[]=[];motes:{dot:Phaser.GameObjects.Arc;x:number;y:number;phase:number}[]=[];
   reveal:{stage:number;time:number;route:MapPoint[];length:number}|null=null;
   lastReveal:number|null|undefined=null;
   // A tapped map node: walk the road there, then report arrival once (any other move cancels the report).
   walkId=0;walkGoal:number|null=null;
   upgrades:{before:Phaser.GameObjects.Image;after:Phaser.GameObjects.Image}[]=[];
   nodeSprites=new Map<string,NodeSprite>();nodeVersion=-1;nodesDrawn=false;beads!:Phaser.Textures.CanvasTexture;fxId=0;hop={lift:0};
   preload(){
    // The bundled atlas is optional: existing walk art remains the fallback.
    if(live.current.encounterIds.length)for(const [actor,url] of Object.entries(import.meta.glob<string>('/public/assets/map-encounter/map-*-reaction.webp',{eager:true,import:'default',query:'?url'}))){
     const name=actor.includes('-hero-')?'researcher':'companion';
     this.load.spritesheet(`reaction-${name}`,url,{frameWidth:256,frameHeight:256});
    }

    this.load.image('island','/assets/generated/workshop-island.webp');
    for(const name of PLAY_ART)this.load.image('mp-'+name,`/assets/map-play/${name}.webp`);
    this.load.image('researcher','/assets/generated/researcher.webp');
    this.load.image('companion','/assets/generated/companion.webp');
    this.load.image('fallback-researcher','/assets/characters/tori.webp');
    this.load.image('fallback-companion','/assets/characters/moru.webp');
    for(const name of Object.keys(WALKERS) as (keyof typeof WALKERS)[])for(const direction of WALK_DIRECTIONS)for(let frame=1;frame<=4;frame++)this.load.image(walkKey(name,direction,frame),`/assets/generated/walk/${name}/${direction}-${frame}.webp`);
   }
   create(){
    if(!this.textures.exists('island')){live.current.onFailure?.();return;}
    const p=live.current;
    if(this.textures.exists('island'))this.add.image(MAP_WIDTH/2,MAP_HEIGHT/2,'island').setDisplaySize(MAP_WIDTH,MAP_HEIGHT);
    if(this.textures.exists('island'))this.makeUpgrades();
    this.createDusk();this.createLights();
    this.overlay=this.add.graphics().setDepth(3.5);
    for(const name of PLAY_ART)if(this.textures.exists('mp-'+name))this.textures.get('mp-'+name).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.fxId=mapScene.fx?.id??0;
    this.beads=this.textures.createCanvas('beads',MAP_WIDTH,MAP_HEIGHT)!;this.beads.setFilter(Phaser.Textures.FilterMode.LINEAR);this.add.image(0,0,'beads').setOrigin(0).setDepth(3.3);
    worldDestinations.forEach((_,i)=>{
     const area=buildingCenter(i);
     this.add.zone(area.x,area.y,200,190).setInteractive().on('pointerup',()=>{if(!this.isPaused()&&!live.current.hand&&this.drag&&!this.drag.moved&&!this.pinch)live.current.onSelect(i);});
    });
    const start=p.reveal!=null?worldDestinations[p.reveal]:lastSpot??roadNodes.spawn;
    this.pos={x:start.x,y:start.y};this.friendPos=walkRoad(this.pos,{x:-.8,y:.6},FOLLOW_GAP);this.doorLatch=doorAt(this.pos);this.center={x:this.pos.x,y:this.pos.y-50};
    this.shadow=this.add.ellipse(this.pos.x,this.pos.y,46,15,0x143328,.32).setDepth(4);
    this.friendShadow=this.add.ellipse(this.friendPos.x,this.friendPos.y,38,12,0x143328,.28).setDepth(4);
    this.avatar=this.add.image(this.pos.x,this.pos.y,this.textures.exists('researcher')?'researcher':'fallback-researcher').setOrigin(.5,1).setDisplaySize(64,96).setDepth(5);
    this.friend=this.add.image(this.friendPos.x,this.friendPos.y,this.textures.exists('companion')?'companion':'fallback-companion').setOrigin(.5,1).setDisplaySize(52,78).setDepth(5);
    if(!p.reduced)for(let i=0;i<30;i++){const x=Phaser.Math.Between(60,MAP_WIDTH-60),y=Phaser.Math.Between(60,MAP_HEIGHT-60);this.motes.push({dot:this.add.circle(x,y,Phaser.Math.Between(2,3),0xfff3b8,.5).setDepth(4.5),x,y,phase:Math.random()*6.28});}
    const camera=this.cameras.main;
    // Size the camera explicitly: Phaser skips cameras whose size drifted from the previous game size.
    this.scale.on('resize',(size:Phaser.Structs.Size)=>camera.setSize(size.width,size.height));
    // Report after drawing so DOM labels match the exact frame on screen (worldView is the rendered top-left corner).
    const report=()=>{const view=camera.worldView,friend={x:this.friend.x,y:this.friend.y-this.friend.displayHeight*this.friend.originY},key=`${view.x.toFixed(1)},${view.y.toFixed(1)},${camera.zoom.toFixed(4)},${friend.x.toFixed(1)},${friend.y.toFixed(1)},${Math.floor(performance.now()/250)}`;if(key!==this.lastCamera){this.lastCamera=key;live.current.onCamera?.(view.x,view.y,camera.zoom,friend);}};
    this.game.events.on(Phaser.Core.Events.POST_RENDER,report);this.events.once('shutdown',()=>this.game.events.off(Phaser.Core.Events.POST_RENDER,report));
    const ready=()=>live.current.onReady?.();
    this.game.events.once(Phaser.Core.Events.POST_RENDER,ready);this.events.once('shutdown',()=>this.game.events.off(Phaser.Core.Events.POST_RENDER,ready));
    // One finger drags immediately; two fingers zoom around a world point.
    const gesture=()=>{const [a,b]=this.fingers.values();return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,gap:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};};
    const snapshot=(id:number,x:number,y:number,moved=false)=>({id,x,y,center:{...this.center},moved});
    const beginPan=()=>{this.keys.clear();this.path=[];this.doorPath=false;this.walkGoal=null;host.current?.classList.add('dragging');live.current.onPan?.();};
    this.input.on('pointerdown',(pointer:Phaser.Input.Pointer)=>{
     if(this.isPaused()||pointer.button!==0)return;
     this.fingers.set(pointer.id,{x:pointer.x,y:pointer.y});
     if(this.fingers.size===1)this.drag=snapshot(pointer.id,pointer.x,pointer.y);
     if(this.fingers.size===2){const at=gesture(),point=camera.getWorldPoint(at.x,at.y);this.drag=snapshot(pointer.id,at.x,at.y,true);this.pinch={gap:at.gap,ratio:camera.zoom/this.normalZoom(),point};beginPan();}
    });
    this.input.on('pointermove',(pointer:Phaser.Input.Pointer)=>{
     if(!pointer.isDown||!this.fingers.has(pointer.id)||this.isPaused())return;
     this.fingers.set(pointer.id,{x:pointer.x,y:pointer.y});
     if(this.pinch&&this.fingers.size>=2){const at=gesture();this.zoomAt(this.pinch.ratio*at.gap/this.pinch.gap,this.pinch.point,at);return;}
     if(!this.drag||this.drag.id!==pointer.id||live.current.overview)return;
     const dx=pointer.x-this.drag.x,dy=pointer.y-this.drag.y;
     if(!this.drag.moved&&Math.hypot(dx,dy)<DRAG_THRESHOLD)return;
     if(!this.drag.moved){this.drag.moved=true;this.panHand||=!live.current.hand;this.freeZoom=camera.zoom/this.normalZoom();beginPan();}
     this.freeCenter={x:this.drag.center.x-dx/camera.zoom,y:this.drag.center.y-dy/camera.zoom};
     this.updateCamera(0);
    });
    const finish=(pointer:Phaser.Input.Pointer,objects:Phaser.GameObjects.GameObject[]=[],allowWalk=false)=>{
     this.fingers.delete(pointer.id);const drag=this.drag;
     if(allowWalk&&drag?.id===pointer.id&&!drag.moved&&!this.pinch&&!objects.length&&!this.isPaused()&&!live.current.hand){this.doorPath=false;this.walkGoal=null;live.current.onMoveStart?.();live.current.onFollow?.();this.path=routeBetween(this.pos,camera.getWorldPoint(pointer.x,pointer.y));if(live.current.reduced)this.teleport();}
     if(this.fingers.size<2)this.pinch=null;
     if(!this.fingers.size){this.drag=null;host.current?.classList.remove('dragging');}
    };
    this.input.on('pointerup',(pointer:Phaser.Input.Pointer,objects:Phaser.GameObjects.GameObject[])=>finish(pointer,objects,true));
    this.input.on('pointerupoutside',(pointer:Phaser.Input.Pointer)=>finish(pointer));
    this.input.on('wheel',(pointer:Phaser.Input.Pointer,_objects:Phaser.GameObjects.GameObject[],_dx:number,dy:number,_dz:number)=>{
     if(this.isPaused())return;const point=camera.getWorldPoint(pointer.x,pointer.y);beginPan();
     this.zoomAt(camera.zoom/this.normalZoom()*Math.exp(-dy*.0015),point,pointer);host.current?.classList.remove('dragging');
    });
    const keyboard=this.input.keyboard;
    keyboard?.on('keydown',(event:KeyboardEvent)=>{if(this.isPaused()||this.typing()||event.ctrlKey||event.altKey||event.metaKey)return;if(this.directionFor(event.code)){event.preventDefault();if(!event.repeat){this.cancelGesture();this.path=[];this.doorPath=false;this.walkGoal=null;live.current.onMoveStart?.();live.current.onFollow?.();}this.keys.add(event.code);}});
    keyboard?.on('keyup',(event:KeyboardEvent)=>this.keys.delete(event.code));
    const clear=()=>{this.keys.clear();this.cancelGesture();};window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
    // game.destroy() sends the scene 'destroy', not 'shutdown': remove on both, or every map visit leaves these listeners (and the scene they hold) behind.
    const off=()=>{window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);};this.events.once('shutdown',off);this.events.once('destroy',off);
   }
   cancelGesture(){this.drag=null;this.pinch=null;this.fingers.clear();host.current?.classList.remove('dragging');}
   makeUpgrades(){
    const art=this.textures.get('island').getSourceImage() as HTMLImageElement;
    this.upgrades=worldDestinations.map((_,i)=>{
     const layers=([false,true] as const).map(restored=>{
      const patch=drawWorkshopChange(art,i,restored),key=`workshop-${i}-${restored}`;
      this.textures.addCanvas(key,patch.canvas);
      return this.add.image(patch.x,patch.y,key).setOrigin(0).setDepth(restored?1:.1);
     });
     return {before:layers[0],after:layers[1]};
    });
   }
   createDusk(){
    const width=MAP_WIDTH*DUSK_SCALE,height=MAP_HEIGHT*DUSK_SCALE;
    this.duskBase.width=width;this.duskBase.height=height;
    this.dusk=this.textures.createCanvas('dusk',width,height)!;this.dusk.setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.duskImage=this.add.image(0,0,'dusk').setOrigin(0).setScale(1/DUSK_SCALE).setDepth(3);
   }
   createLights(){
    const glow=this.textures.createCanvas('glow',128,128)!,context=glow.context,gradient=context.createRadialGradient(64,64,4,64,64,64);
    gradient.addColorStop(0,'rgba(255,238,170,.95)');gradient.addColorStop(.35,'rgba(255,205,110,.42)');gradient.addColorStop(1,'rgba(255,190,80,0)');
    context.fillStyle=gradient;context.fillRect(0,0,128,128);glow.setFilter(Phaser.Textures.FilterMode.LINEAR);glow.refresh();
    this.glows=worldLights.map((light,i)=>({image:this.add.image(light.x,light.y,'glow').setScale(light.r/64).setBlendMode(Phaser.BlendModes.ADD).setDepth(3.2).setVisible(false),stage:light.stage,phase:i*1.7}));
    this.orb=this.add.image(0,0,'glow').setScale(.9).setBlendMode(Phaser.BlendModes.ADD).setDepth(6).setVisible(false);
   }
   paintDusk(){
    const p=live.current,grow=this.reveal?Math.min(1,this.reveal.time/REVEAL_LIGHT):1,level=Math.min(5,p.recovered)-(this.reveal?1-grow:0),dark=DUSK*(1-level/5);
    this.duskImage.setVisible(dark>.005);if(dark<=.005)return;
    const key=`${dark.toFixed(3)}|${grow.toFixed(2)}|${p.nextStage}`,spot=`${Math.round(this.pos.x/3)},${Math.round(this.pos.y/3)}`;
    if(key===this.duskKey&&spot===this.duskSpot)return;
    if(key!==this.duskKey){
     const base=this.duskBase.getContext('2d')!;
     base.setTransform(DUSK_SCALE,0,0,DUSK_SCALE,0,0);base.globalCompositeOperation='source-over';base.clearRect(0,0,MAP_WIDTH,MAP_HEIGHT);
     base.fillStyle=`rgba(9,31,42,${dark})`;base.fillRect(0,0,MAP_WIDTH,MAP_HEIGHT);base.globalCompositeOperation='destination-out';
     for(let i=0;i<Math.min(5,p.recovered);i++)this.clearLight(base,buildingCenter(i),Math.max(40,340*(this.reveal?.stage===i?grow:1)),1);
     if(p.nextStage<5)this.clearLight(base,buildingCenter(p.nextStage),210,.72);
     this.clearLight(base,buildingCenter(5),130+p.recovered*30,.6);
    }
    this.duskKey=key;this.duskSpot=spot;
    const context=this.dusk.context;
    context.setTransform(1,0,0,1,0,0);context.globalCompositeOperation='source-over';context.clearRect(0,0,this.duskBase.width,this.duskBase.height);context.drawImage(this.duskBase,0,0);
    context.setTransform(DUSK_SCALE,0,0,DUSK_SCALE,0,0);context.globalCompositeOperation='destination-out';this.clearLight(context,{x:this.pos.x,y:this.pos.y-30},200,1);context.globalCompositeOperation='source-over';
    this.dusk.refresh();
   }
   clearLight(context:CanvasRenderingContext2D,{x,y}:MapPoint,radius:number,strength:number){
    const light=context.createRadialGradient(x,y,radius*.2,x,y,radius);
    light.addColorStop(0,`rgba(0,0,0,${strength})`);light.addColorStop(.55,`rgba(0,0,0,${strength*.85})`);light.addColorStop(1,'rgba(0,0,0,0)');
    context.fillStyle=light;context.fillRect(x-radius,y-radius,radius*2,radius*2);
   }
   startReveal(stage:number){
    const door=worldDestinations[stage],route=[{x:door.x,y:door.y},...routeBetween(door,worldDestinations[5])];
    this.reveal={stage,time:0,route,length:pathLength(route)};this.center=buildingCenter(stage);this.ripple(door.x,door.y-40);
   }
   stepReveal(delta:number){
    const reveal=this.reveal;if(!reveal)return;const before=reveal.time;reveal.time+=delta;
    const t=Phaser.Math.Clamp((reveal.time-REVEAL_LIGHT*.6)/REVEAL_TRAVEL,0,1),eased=t*t*(3-2*t),point=pointAlong(reveal.route,reveal.length*eased);
    this.orb.setVisible(t>0&&t<1).setPosition(point.x,point.y-14).setScale(.75+Math.sin(reveal.time/90)*.08);
    if(t>0&&Math.floor(reveal.time/110)!==Math.floor(before/110))this.dust(point.x,point.y-10,0xffe59a,1.6);
    if(before<REVEAL_LIGHT*.6+REVEAL_TRAVEL&&reveal.time>=REVEAL_LIGHT*.6+REVEAL_TRAVEL)this.ripple(768,420);
    if(reveal.time>=REVEAL_END){this.reveal=null;this.orb.setVisible(false);this.duskKey='';live.current.onRevealEnd?.();}
   }
   revealFocus():MapPoint|null{
    const reveal=this.reveal;if(!reveal)return null;
    if(reveal.time<REVEAL_LIGHT*.6)return buildingCenter(reveal.stage);
    const t=Math.min(1,(reveal.time-REVEAL_LIGHT*.6)/REVEAL_TRAVEL);return pointAlong(reveal.route,reveal.length*t*t*(3-2*t));
   }
   ripple(x:number,y:number){
    const ring=this.add.circle(x,y,46).setStrokeStyle(4,0xfff1a8,1).setDepth(4.6);
    this.tweens.add({targets:ring,scale:3,alpha:0,duration:900,ease:'Sine.easeOut',onComplete:()=>ring.destroy()});
   }
   dust(x:number,y:number,color=0xe9d9a8,grow=1){
    const puff=this.add.circle(x,y,5,color,.55).setDepth(4.4);
    this.tweens.add({targets:puff,scale:2.4*grow,alpha:0,y:y-6,duration:420,ease:'Sine.easeOut',onComplete:()=>puff.destroy()});
   }
   isPaused(){return !!live.current.paused||!!this.reveal||document.hidden||!!host.current?.closest('[inert]');}
   typing(){return !!document.activeElement?.matches('input,select,textarea,[contenteditable=true]');}
   directionFor(code:string):MapDirection|undefined{return ({ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'} as Record<string,MapDirection>)[code];}
   heldVector(direction:MapDirection|null|undefined):MapPoint|null{
    const held=[direction,...[...this.keys].map(code=>this.directionFor(code))].filter(Boolean) as MapDirection[];
    const x=held.reduce((sum,d)=>sum+VECTORS[d].x,0),y=held.reduce((sum,d)=>sum+VECTORS[d].y,0),length=Math.hypot(x,y);
    return length?{x:x/length,y:y/length}:null;
   }
   teleport(){const end=this.path[this.path.length-1];if(end)this.pos={...end};this.path=[];this.trail=[];}
   moveTo(next:MapPoint){
    this.facing=facingFor(next.x-this.pos.x,next.y-this.pos.y,this.facing);
    this.pos=next;lastSpot=next;
    const head=this.trail[0];if(!head||Math.hypot(head.x-next.x,head.y-next.y)>5){this.trail.unshift(next);this.trail.length=Math.min(this.trail.length,40);}
   }
   walk(delta:number){
    const p=live.current,dt=Math.min(delta,50)/1000,held=this.heldVector(p.direction),from=this.pos;
    if(held){
     if(!this.manualOn){this.manualOn=true;this.cancelGesture();this.path=[];this.doorPath=false;this.walkGoal=null;p.onMoveStart?.();p.onFollow?.();}
     this.moveTo(walkRoad(this.pos,held,WALK_SPEED*dt));
    }else{
     this.manualOn=false;
     if(this.path.length){
      const next=this.path[0],distance=Math.hypot(next.x-this.pos.x,next.y-this.pos.y),step=ROUTE_SPEED*dt;
      if(distance<=step){this.moveTo({...next});this.path.shift();}
      else this.moveTo({x:this.pos.x+(next.x-this.pos.x)/distance*step,y:this.pos.y+(next.y-this.pos.y)/distance*step});
     }
     if(!this.path.length&&this.walkGoal!==null){const id=this.walkGoal;this.walkGoal=null;this.arrive();p.onWalkEnd?.(id);}
    }
    return Math.hypot(this.pos.x-from.x,this.pos.y-from.y)>.3;
   }
   watchDoors(){
    const p=live.current,door=doorAt(this.pos);
    if(p.target!==null&&this.doorPath&&this.path.length)return;
    if(door===this.doorLatch)return;
    const left=door<0;this.doorLatch=door;
    if(left){this.announced=-1;p.onLeave?.();}else{this.announced=door;p.onArrive(door);}
   }
   watchTarget(){
    const p=live.current;if(p.target===this.lastTarget)return;
    this.lastTarget=p.target;if(p.target===null){if(this.doorPath)this.path=[];this.doorPath=false;this.announced=-1;return;}
    const door=worldDestinations[p.target];this.doorPath=true;this.walkGoal=null;
    if(this.doorLatch===p.target){this.path=[];if(this.announced!==p.target){this.announced=p.target;p.onArrive(p.target);}return;}
    this.path=routeBetween(this.pos,door);if(p.reduced)this.teleport();
   }
   watchWalk(){
    const w=live.current.walkTo;if(!w||w.id===this.walkId)return;
    this.walkId=w.id;this.cancelGesture();this.keys.clear();this.doorPath=false;this.path=routeBetween(this.pos,w);this.walkGoal=w.id;
    live.current.onFollow?.();this.pressNode(w);if(live.current.reduced)this.teleport();
   }
   // ---- play layer: medals, golden path, sparkles ----
   lockedArt(key:string){
    // The canvas renderer has no tint: locked medals get their own grey, darker copy.
    const locked=key+'-locked';if(this.textures.exists(locked))return locked;
    const source=this.textures.get(key).getSourceImage() as HTMLImageElement,canvas=document.createElement('canvas');canvas.width=source.width;canvas.height=source.height;
    const ctx=canvas.getContext('2d');if(!ctx)return key;ctx.drawImage(source,0,0);
    const data=ctx.getImageData(0,0,canvas.width,canvas.height),d=data.data;
    for(let i=0;i<d.length;i+=4){const grey=(d[i]*.3+d[i+1]*.55+d[i+2]*.15)*.62;d[i]=grey*.92;d[i+1]=grey;d[i+2]=grey*1.08;}
    ctx.putImageData(data,0,0);this.textures.addCanvas(locked,canvas)?.setFilter(Phaser.Textures.FilterMode.LINEAR);return locked;
   }
   syncNodes(){
    if(mapScene.version===this.nodeVersion)return;
    const first=!this.nodesDrawn,calm=live.current.reduced;this.nodeVersion=mapScene.version;
    const next=new Map(mapScene.nodes.map(n=>[n.id,n]));
    for(const [id,sprite] of this.nodeSprites){
     const n=next.get(id);if(n&&n.kind===sprite.view.kind&&n.state===sprite.view.state&&n.x===sprite.view.x&&n.y===sprite.view.y)continue;
     if(!n&&sprite.view.kind==='gem'&&!first)this.burst(sprite.view.x,sprite.view.y-18,!calm);
     sprite.medal.destroy();sprite.badge?.destroy();sprite.glow?.destroy();this.nodeSprites.delete(id);
    }
    for(const n of mapScene.nodes){
     if(this.nodeSprites.has(n.id))continue;
     const art=NODE_ART[n.kind],base='mp-'+art.key;if(!this.textures.exists(base))continue;
     const sorted=n.kind==='gem'||n.kind==='trophy',medal=this.add.image(n.x,n.y,n.state==='locked'?this.lockedArt(base):base).setOrigin(.5,art.oy),scale=art.width/medal.width;
     medal.setScale(scale).setDepth(sorted?5+n.y/10000:3.6+n.y/100000);
     const sprite:NodeSprite={view:n,medal,scale,phase:(n.x+n.y)%7};
     const lively=n.state==='current'||n.kind==='gem'||n.kind==='chest'&&n.state==='open'||n.kind==='trophy';
     if(lively)sprite.glow=this.add.image(n.x,n.y-(sorted?24:6),'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(art.width/64*(sorted?1.5:1.15)).setDepth(sorted?4.9:3.55);
     const badge=n.state==='done'&&!sorted?'mp-badge-check':n.state==='locked'?'mp-badge-lock':'';
     if(badge&&this.textures.exists(badge)){const b=this.add.image(n.x+art.width*.36,n.y-art.width*.34,badge);sprite.badge=b.setScale(28/b.width).setDepth(3.9);}
     this.nodeSprites.set(n.id,sprite);
     if(!first&&!calm){
      medal.setScale(0);this.tweens.add({targets:medal,scale,duration:420,ease:'Back.easeOut'});
      if(sprite.badge){const b=sprite.badge,to=b.scale;b.setScale(0);this.tweens.add({targets:b,scale:to,delay:220,duration:320,ease:'Back.easeOut'});}
      if(sorted)this.rays(n.x,n.y-26,1.1);
     }
    }
    this.nodesDrawn=this.nodesDrawn||mapScene.nodes.length>0;this.bakeBeads();
   }
   // Golden beads follow every road; the ones leading to a place that is open now shine, the rest stay faint.
   bakeBeads(){
    const ctx=this.beads.context;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,MAP_WIDTH,MAP_HEIGHT);
    if(!this.textures.exists('mp-bead')){this.beads.refresh();return;}
    const bead=this.textures.get('mp-bead').getSourceImage() as HTMLImageElement,gold=new Set<string>(),edge=(a:string,b:string)=>a<b?a+'|'+b:b+'|'+a;
    for(const n of mapScene.nodes)if(n.road&&n.state!=='locked'&&n.road!=='spawn'){let prev='spawn';for(const id of roadRoute('spawn',n.road)){gold.add(edge(prev,id));prev=id;}}
    let carry=0,last='';
    for(const [a,b] of roadEdges){
     if(a!==last)carry=BEAD_GAP/2;last=b;
     const from=roadNodes[a],to=roadNodes[b],length=Math.hypot(to.x-from.x,to.y-from.y),on=gold.has(edge(a,b)),size=on?18:11;
     ctx.globalAlpha=on?1:.38;
     let d=carry;for(;d<=length;d+=BEAD_GAP){const x=from.x+(to.x-from.x)*d/length,y=from.y+(to.y-from.y)*d/length;ctx.drawImage(bead,x-size/2,y-size/2,size,size);}
     carry=d-length;
    }
    ctx.globalAlpha=1;this.beads.refresh();
   }
   drawNodes(time:number){
    this.syncNodes();if(live.current.reduced)return;
    for(const s of this.nodeSprites.values()){
     if(!s.glow||this.tweens.isTweening(s.medal))continue;
     const wave=Math.sin(time/380+s.phase),kind=s.view.kind;
     if(kind==='gem'){s.medal.y=s.view.y+wave*4;s.medal.setAngle(wave*7);}
     else if(kind!=='trophy')s.medal.setScale(s.scale*(1+wave*.035));
     s.glow.setAlpha(.5+wave*.28);
    }
   }
   pressNode(point:MapPoint){
    if(live.current.reduced)return;
    for(const s of this.nodeSprites.values())if(s.view.kind!=='trophy'&&Math.hypot(s.view.x-point.x,s.view.y-point.y)<4&&!this.tweens.isTweening(s.medal))
     this.tweens.add({targets:s.medal,scale:s.scale*.86,duration:90,yoyo:true,ease:'Sine.easeOut'});
   }
   rays(x:number,y:number,size=1){
    if(!this.textures.exists('mp-rays'))return;
    const ring=this.add.image(x,y,'mp-rays').setDepth(5.5).setBlendMode(Phaser.BlendModes.ADD),to=110*size/ring.width;
    ring.setScale(to*.25);this.tweens.add({targets:ring,scale:to,angle:40,alpha:0,duration:650,ease:'Cubic.easeOut',onComplete:()=>ring.destroy()});
   }
   // A sparkle is picked up: light bursts, small stars fly out, then it is gone.
   burst(x:number,y:number,lively:boolean){
    if(!lively)return;this.rays(x,y,1.3);
    if(this.textures.exists('mp-sparkle'))for(let i=0;i<7;i++){
     const angle=-Math.PI/2+(i-3)*.42,star=this.add.image(x,y,'mp-sparkle').setDepth(5.6);star.setScale(22/star.width);
     this.tweens.add({targets:star,x:x+Math.cos(angle)*(52+i%3*14),y:y+Math.sin(angle)*(58+i%2*18),angle:180,alpha:0,scale:star.scale*.4,duration:620+i*35,ease:'Quad.easeOut',onComplete:()=>star.destroy()});
    }
    if(this.textures.exists('mp-gem')){const gem=this.add.image(x,y,'mp-gem').setDepth(5.7);gem.setScale(36/gem.width);this.tweens.add({targets:gem,y:y-70,scale:gem.scale*1.5,alpha:0,duration:560,ease:'Back.easeIn',onComplete:()=>gem.destroy()});}
   }
   // The walker reaches a tapped medal: a ring of light on the ground and a small ripple.
   arrive(){if(live.current.reduced)return;this.ripple(this.pos.x,this.pos.y-4);this.rays(this.pos.x,this.pos.y-18,.8);}
   // Rubber pad under the walker: pressed flat, then back to its own shape, and the walker bounces up with it.
   playFx(){
    const fx=mapScene.fx;if(!fx||fx.id===this.fxId)return;this.fxId=fx.id;
    if(live.current.reduced||!this.textures.exists('mp-prop-rubber'))return;
    const pad=this.add.image(fx.x,fx.y+10,'mp-prop-rubber').setOrigin(.5,.86).setDepth(4.2),s=72/pad.width;pad.setScale(0);
    this.tweens.add({targets:pad,scale:s,duration:220,ease:'Back.easeOut'});
    this.tweens.add({targets:pad,scaleY:s*.5,scaleX:s*1.14,delay:330,duration:280,ease:'Sine.easeIn'});
    this.tweens.add({targets:this.hop,lift:-7,delay:330,duration:280,ease:'Sine.easeIn'});
    this.tweens.add({targets:pad,scaleY:s,scaleX:s,delay:640,duration:520,ease:'Elastic.easeOut'});
    this.tweens.add({targets:this.hop,lift:54,delay:640,duration:300,ease:'Quad.easeOut'});
    this.tweens.add({targets:this.hop,lift:0,delay:940,duration:300,ease:'Quad.easeIn',onComplete:()=>{this.dust(fx.x-10,fx.y);this.dust(fx.x+10,fx.y);}});
    this.time.delayedCall(660,()=>this.rays(fx.x,fx.y-20,1));
    this.tweens.add({targets:pad,alpha:0,delay:1600,duration:280,onComplete:()=>pad.destroy()});
   }
   // A frame swap keeps feet on the road: every frame shares a canvas and a bottom-centre origin.
   pose(image:Phaser.GameObjects.Image,name:keyof typeof WALKERS,direction:MapDirection,frame:number,breath=0){
    const key=walkKey(name,direction,frame);if(!this.textures.exists(key))return;
    const outlined=outlineActor(this.textures,key),pad=outlined===key?0:OUTLINE_PAD;
    if(image.texture.key!==outlined){image.setTexture(outlined);image.setOrigin(.5,1-pad/image.frame.height);}
    const scale=WALKERS[name].height/(image.frame.height-pad*2);image.setScale(scale,scale*(1+breath/WALKERS[name].height));
   }
   drawCharacters(time:number,walking:boolean){
    const p=live.current,animate=!p.reduced,step=this.elapsed/125,frame=walking&&animate?Math.floor(step)%4+1:2,lift=walking&&animate?Math.abs(Math.sin(step*Math.PI/2))*2:0;
    this.avatar.setPosition(this.pos.x,this.pos.y-lift-this.hop.lift);this.pose(this.avatar,'researcher',this.facing,frame,animate&&!walking?Math.sin(time/520)*1.2:0);
    this.shadow.setPosition(this.pos.x,this.pos.y-2);
    const gap=this.trail.length>1?pointAlong(this.trail,FOLLOW_GAP):this.friendPos,dx=gap.x-this.friendPos.x,dy=gap.y-this.friendPos.y,follow=p.reduced?1:.2;
    const friendWalking=Math.hypot(dx,dy)>1;this.friendFacing=facingFor(dx,dy,this.friendFacing);this.friendPos={x:this.friendPos.x+dx*follow,y:this.friendPos.y+dy*follow};
    this.friend.setPosition(this.friendPos.x,this.friendPos.y);this.pose(this.friend,'companion',this.friendFacing,friendWalking&&animate?(Math.floor(step)+2)%4+1:2);
    this.friendShadow.setPosition(this.friendPos.x,this.friendPos.y-2);
    this.avatar.setDepth(5+this.pos.y/10000);this.friend.setDepth(5+this.friendPos.y/10000);
    if(walking&&animate&&time>this.dustAt){this.dustAt=time+260;this.dust(this.pos.x+Phaser.Math.Between(-9,9),this.pos.y-2);}
   }
   drawOverlay(time:number){
    const p=live.current,g=this.overlay;g.clear();
    if(p.overview){const edge=4/this.cameras.main.zoom;g.lineStyle(edge,0xf6e3ad,.95);g.strokeRect(0,0,MAP_WIDTH,MAP_HEIGHT);}
    if(!this.path.length)return;
    const line=[this.pos,...this.path],total=pathLength(line),spacing=26,offset=p.reduced?0:(time/30)%spacing;
    for(let distance=offset+18;distance<total-8;distance+=spacing){const dot=pointAlong(line,distance);g.fillStyle(0x24463a,.34);g.fillCircle(dot.x,dot.y+2,6);g.fillStyle(0xfff5bd,.96);g.fillCircle(dot.x,dot.y,4);}
    if(p.target===null){const end=line[line.length-1];g.lineStyle(3,0xfff5bd,.92);g.strokeEllipse(end.x,end.y,34,15);}
   }
   drawLights(time:number){
    const p=live.current,grow=this.reveal?Math.min(1,this.reveal.time/REVEAL_LIGHT):1;
    this.upgrades.forEach(({before,after},i)=>{
     const amount=i===5?Number(p.coreComplete):i<p.recovered?(this.reveal?.stage===i?grow:1):0;
     before.setVisible(amount<1).setAlpha(1-amount);
     after.setVisible(amount>0).setAlpha(amount);
    });
    for(const light of this.glows){
     const flicker=p.reduced?1:.84+Math.sin(time/640+light.phase)*.16;
     if(light.stage===5){light.image.setVisible(true).setAlpha((p.coreComplete?.9:.16+p.recovered*.06)*flicker);continue;}
     const on=light.stage<p.recovered;light.image.setVisible(on);if(on)light.image.setAlpha(flicker*.55*(this.reveal?.stage===light.stage?grow:1));
    }
    for(const mote of this.motes)mote.dot.setPosition(mote.x+Math.sin(time/1900+mote.phase)*26,mote.y+Math.cos(time/2500+mote.phase)*18).setAlpha(.28+Math.sin(time/900+mote.phase)*.22);
   }
   normalZoom(){
    const {width,height}=this.cameras.main;return Math.max(width/MAP_WIDTH,height/MAP_HEIGHT)*(height>width?1.15:ZOOM_OVER_COVER);
   }
   zoomAt(ratio:number,point:MapPoint,at:MapPoint){
    const camera=this.cameras.main,min=Math.max(camera.width/MAP_WIDTH,camera.height/MAP_HEIGHT)/this.normalZoom();
    this.freeZoom=Phaser.Math.Clamp(ratio,min,1.7);
    const zoom=this.normalZoom()*this.freeZoom;
    this.freeCenter={x:point.x-(at.x-camera.width/2)/zoom,y:point.y-(at.y-camera.height/2)/zoom};
    this.updateCamera(0);
   }
   updateCamera(delta:number){
    const camera=this.cameras.main,p=live.current;
    // Some resize sequences (boot behind a dialog, route swaps) can leave the camera at an old size; re-sync every frame.
    if(camera.width!==this.scale.width||camera.height!==this.scale.height)camera.setSize(this.scale.width,this.scale.height);
    const width=camera.width,height=camera.height,short=height<560,top=short?0:96,bottom=short?0:118;
    const overview=p.overview&&!(this.pinch&&this.freeCenter),hand=!overview&&(p.hand||!!this.drag?.moved);
    if(hand&&!this.freeCenter){this.freeCenter={...this.center};this.freeZoom=camera.zoom/this.normalZoom();}
    if(!p.hand&&!p.overview&&!this.drag?.moved&&this.handWas){this.freeCenter=null;this.freeZoom=1;}
    const zoomGoal=overview?Math.min(width/MAP_WIDTH,(height-top-bottom)/MAP_HEIGHT):this.normalZoom()*(hand?Phaser.Math.Clamp(this.freeZoom,Math.max(width/MAP_WIDTH,height/MAP_HEIGHT)/this.normalZoom(),1.7):1);
    const ease=!this.cameraReady||p.reduced||hand?1:-Math.expm1(-Math.max(0,delta)/145);this.cameraReady=true;
    const zoom=Math.abs(zoomGoal-camera.zoom)<.0015?zoomGoal:camera.zoom+(zoomGoal-camera.zoom)*ease;
    const focus=this.revealFocus();
    const want=overview?{x:MAP_WIDTH/2,y:MAP_HEIGHT/2+(bottom-top)/2/zoom}:focus??(hand&&this.freeCenter?this.freeCenter:{x:this.pos.x,y:this.pos.y-50});
    // Standing still, keep the next workshop's medal out from under the top bar and the lower buttons (it sits near the map's top or bottom edge), while the researcher stays in view.
    if(!overview&&!focus&&!hand&&!this.path.length&&!this.manualOn&&want!==this.center){const next=worldDestinations[p.nextStage],halfH=height/2/zoom,above=(short?72:110)/zoom,below=(short?92:150)/zoom,keep=70/zoom;
     if(next){const lo=next.y-halfH+below,hi=next.y+halfH-above,both=[Math.max(lo,this.pos.y-halfH+keep),Math.min(hi,this.pos.y+halfH-keep)];want.y=both[0]<=both[1]?Phaser.Math.Clamp(want.y,both[0],both[1]):Phaser.Math.Clamp(want.y,lo,Math.max(lo,hi));}}
    if(want!==this.center)this.center={x:this.center.x+(want.x-this.center.x)*ease,y:this.center.y+(want.y-this.center.y)*ease};
    if(!overview){
     const halfWidth=width/2/zoom,halfHeight=height/2/zoom;
     this.center={x:halfWidth*2>=MAP_WIDTH?MAP_WIDTH/2:Phaser.Math.Clamp(this.center.x,halfWidth,MAP_WIDTH-halfWidth),y:halfHeight*2>=MAP_HEIGHT?MAP_HEIGHT/2:Phaser.Math.Clamp(this.center.y,halfHeight,MAP_HEIGHT-halfHeight)};
    }
    if(hand)this.freeCenter={...this.center};
    this.handWas=Boolean(p.hand||this.handWas&&p.overview);if(this.handSeen&&!p.hand)this.panHand=false;this.handSeen=!!p.hand;camera.setZoom(zoom);camera.centerOn(this.center.x,this.center.y);
   }
   clearStage:string|null=null;
   drawReactions(){
    if(live.current.clearStage)this.clearStage=live.current.clearStage;
    if(!encounters){
     const p=live.current;
     encounters=mountMapEncounters({requiredFoes:0,host:element,clearStage:()=>this.clearStage,controls:element.closest('.world-page')?.querySelector<HTMLElement>('.map-next-stack')??element,stages:mapVillainStages.filter(stage=>p.encounterIds.includes(stage.id)),progress:p.mapHits,
      // rewardCardDue: an achievement card is waiting to open (or open), so the villains and their finale wait behind it.
      // panHand: hand mode a slide on the map turned on (a palm resting on the tablet does it). It does not lock the attack, and a hit ends it (the hand button's mode still locks).
      blocked:()=>this.isPaused()||!!live.current.overview||!!live.current.hand&&!this.panHand||!!this.reveal||this.path.length>0||rewardCardDue(),
      reduced:()=>live.current.reduced,onSave:patch=>{if(this.panHand){this.drag=null;this.panHand=false;live.current.onFollow?.();}for(const [id,hits] of Object.entries(patch))if(hits>(live.current.mapHits?.[id]??0))live.current.onMapHit(id,hits);},
      art:{left:import.meta.env.BASE_URL+'assets/map-encounter/map-villain-poses-left.webp',right:import.meta.env.BASE_URL+'assets/map-encounter/map-villain-poses-right.webp',frames:6},
      palette:'#43e2dc',reach:112,contact:26,// The victory jingle is for a finale without cards: after the full-set jingle it stays silent.
      tone:(kind,hits)=>{if(kind==='victory'&&rewardSetCelebrated())return;playSound(kind==='hit'||kind==='finish'?(hits===1?'map-hit-1':hits===2?'map-hit-2':'map-hit-3'):mapTones[kind]);},
      // A villain's line waits for Moru's guide line (2 s at most, else it is skipped) instead of cutting it.
      say:text=>playTurnLine(voiceFor(text),'villain'),
      // The bubble stays while its own line is still being read.
      speaking:text=>lineSpeaking(voiceFor(text)),
     });
    }
    const camera=this.cameras.main;
    const reactions=encounters.update({hero:this.pos,ally:this.friendPos,scale:camera.zoom,
     project:p=>({x:camera.width/2+(p.x-camera.midPoint.x)*camera.zoom,y:camera.height/2+(p.y-camera.midPoint.y)*camera.zoom})});
    this.react(this.avatar,'researcher',reactions.hero);this.react(this.friend,'companion',reactions.ally);
   }
   react(image:Phaser.GameObjects.Image,name:keyof typeof WALKERS,pose:MapReaction|null){
    if(!pose){image.setAngle(0).clearTint();return;}
    const key=`reaction-${name}`,row=(pose.kind==='hurt'?2:0)+(pose.direction>0?1:0);
    if(this.textures.exists(key)){
     image.setTexture(key,row*4+pose.frame).setOrigin(.5,240/256).setScale(WALKERS[name].height/208);
     image.x+=pose.dx;image.setAngle(0).clearTint();return;
    }
    this.pose(image,name,pose.direction<0?'left':'right',pose.frame+1);
    image.x+=pose.dx;image.setAngle(live.current.reduced?0:(pose.kind==='hurt'?-pose.direction:pose.direction)*[0,6,4,0][pose.frame]);
    image.setTint(pose.kind==='hurt'?0xffd5d1:0xc5fff6);
   }
   update(time:number,delta:number){
    if(!this.avatar)return;
    const p=live.current;
    if(p.reveal!==this.lastReveal){
     this.lastReveal=p.reveal;
     // App sets reveal once per newly earned record (never on a reload or a later visit), so the cue sounds once per restored workshop.
     if(p.reveal!==null&&p.reveal!==undefined){this.time.delayedCall(OPEN_CUE,playOpen);if(p.reduced)p.onRevealEnd?.();else this.startReveal(p.reveal);}
    }
    const paused=this.isPaused();let walking=false;
    if(this.reveal)this.stepReveal(delta);
    else if(paused){this.keys.clear();}
    else{this.watchWalk();this.watchTarget();walking=this.walk(delta);if(walking)this.elapsed+=delta;this.watchDoors();}
    // Footsteps only while the position changes: not against a wall, not while a dialog, a card or the reveal pauses the map.
    if(walking&&time>=this.stepAt){this.stepAt=(time-this.stepAt<50?this.stepAt:time)+STEP;playMove('step');}
    this.paintDusk();this.drawLights(time);this.drawNodes(time);this.playFx();this.drawOverlay(time);this.drawCharacters(time,walking);this.updateCamera(delta);this.drawReactions();
   }
  }
  // Own canvas + Scale.NONE: Phaser pools canvases, and a lab game torn down before boot could keep restyling a recycled one.
  const size=()=>({width:Math.max(1,Math.round(host.current?.clientWidth||MAP_WIDTH)),height:Math.max(1,Math.round(host.current?.clientHeight||MAP_HEIGHT))});
  // Phaser 3.90 adds a document 'visibilitychange' listener right after postBoot and never removes it on destroy, so each map visit
  // left one behind. Note the listener Phaser adds in that same synchronous step and remove it with the game.
  let phaserVisibility:EventListenerOrEventListenerObject|null=null;
  const postBoot=()=>{const add=document.addEventListener;document.addEventListener=function(this:Document,type:string,listener:EventListenerOrEventListenerObject,options?:boolean|AddEventListenerOptions){if(type==='visibilitychange'&&!phaserVisibility)phaserVisibility=listener;return add.call(this,type,listener,options);} as typeof add;queueMicrotask(()=>{document.addEventListener=add;});};
  const game=new Phaser.Game({type:Phaser.CANVAS,canvas:document.createElement('canvas'),parent:host.current,...size(),transparent:true,pixelArt:true,roundPixels:true,scene:WorldScene,scale:{mode:Phaser.Scale.NONE},input:{activePointers:3},banner:false,audio:{noAudio:true},callbacks:{postBoot}});
  const observer=new ResizeObserver(()=>{const next=size();if(next.width!==game.scale.width||next.height!==game.scale.height)game.scale.resize(next.width,next.height);});observer.observe(host.current);
  return()=>{observer.disconnect();encounters?.destroy();dropTurnLine('villain');game.destroy(true);if(phaserVisibility)document.removeEventListener('visibilitychange',phaserVisibility);};
 },[]);
 return <div ref={host} className="world-canvas" role="region" aria-label="연구원과 모루가 함께 걷는 숲속 공방 지도. 길 위의 동그라미나 건물 이름을 누르면 그곳까지 걸어가요. 방향키로도 걸을 수 있어요. 손으로 끌면 둘러볼 수 있어요."/>;
}
