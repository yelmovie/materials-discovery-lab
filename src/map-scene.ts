import {roadNodes,type MapPoint} from './domain/worldMap';
import type {Sound} from './services/audio';
// What the map canvas draws for the play layer. MapPlay (React) writes it; WorldCanvas (Phaser) reads it every frame.
export type MapNodeKind='place'|'core'|'foe'|'chest'|'rest'|'gem'|'trophy';
export interface MapNodeView {id:string;x:number;y:number;kind:MapNodeKind;state:'open'|'current'|'done'|'locked';/** Road node the golden path leads to. */road?:string}
export const mapScene={nodes:[] as MapNodeView[],version:0,/** A one-shot effect the canvas plays itself (the rubber pad under the walker). */fx:null as {kind:'rubber';x:number;y:number;id:number}|null};
export function setMapNodes(nodes:MapNodeView[]){mapScene.nodes=nodes;mapScene.version++;}
// Read-only peek for checks and debugging: what the canvas was asked to draw.
if(typeof window!=='undefined')(window as unknown as {__mapNodes?:()=>MapNodeView[]}).__mapNodes=()=>mapScene.nodes;

// Material abilities: one per restored workshop, each showing only a property the learner observed there (S01–S10).
// Each one is used at a fixed road spot and opens one sparkle off the road (hidden) that the walker cannot reach before it.
// blocked: what stands in the way, said when the sparkle is tapped too early (names the obstacle and the property, not the button).
export const mapAbilities:{id:string;name:string;road:string;at:MapPoint;sound:Sound;hidden:MapPoint;blocked:string}[]=[
 {id:'umbrella',name:'우산 천 펼치기 · 물방울이 천 위로 흘러 아래로 새지 않아요',road:'westEnd',at:roadNodes.westEnd,sound:'drop',hidden:{x:392,y:402},blocked:'폭포 물줄기가 쏟아져서 못 가요. 물이 새지 않는 재료가 있으면 좋겠어요.'},
 {id:'glass',name:'투명 유리 대 보기 · 나무판은 뒤가 안 보이고 유리는 뒤가 보여요',road:'ne2',at:roadNodes.ne2,sound:'experiment',hidden:{x:824,y:300},blocked:'개울 속이 흐려서 잘 안 보여요. 뒤가 보이는 재료로 들여다볼까요?'},
 {id:'water',name:'물 옮겨 담기 · 좁은 병에 옮기면 물의 양은 같아도 물높이가 높아져요',road:'eastBridge1',at:roadNodes.eastBridge1,sound:'pour',hidden:{x:1045,y:565},blocked:'연못 바닥이라 손이 안 닿아요. 물높이가 높아지면 떠오를지도 몰라요.'},
 {id:'air',name:'공기 불어 넣기 · 공기가 주머니 안의 공간을 차지해요',road:'se1',at:roadNodes.se1,sound:'air',hidden:{x:770,y:925},blocked:'절벽 아래라 내려갈 수 없어요. 공기로 부풀린 주머니가 있으면 좋겠어요.'},
 {id:'rubber',name:'고무 눌렀다 놓기 · 눌렸던 고무가 원래 모양으로 돌아와요',road:'sw1',at:roadNodes.sw1,sound:'drop',hidden:{x:610,y:860},blocked:'개울 건너편이라 못 가요. 눌렸다 돌아오는 재료로 통통 뛰어 볼까요?'},
];

// Map extras live under their own key so the student record keeps its format. Demo play stays in memory.
const EXTRAS_KEY='material-workshop-mission.map-extras.v1';
export interface MapExtras {used:number[];found:number[];decor:boolean}
const blank=():MapExtras=>({used:[],found:[],decor:false});
let demoExtras=blank();
const indexes=(v:unknown)=>Array.isArray(v)?[...new Set(v.filter(n=>Number.isInteger(n)&&n>=0&&n<mapAbilities.length))]:[];
export function readMapExtras(demo:boolean):MapExtras{
 if(demo)return demoExtras;
 try{const v=JSON.parse(localStorage.getItem(EXTRAS_KEY)||'{}');return {used:indexes(v?.used),found:indexes(v?.found),decor:v?.decor===true};}catch{return blank();}
}
export function writeMapExtras(demo:boolean,value:MapExtras){if(demo){demoExtras=value;return;}try{localStorage.setItem(EXTRAS_KEY,JSON.stringify(value));}catch{/* The map still plays; only the sparkles are not kept. */}}
export function clearMapExtras(){demoExtras=blank();try{localStorage.removeItem(EXTRAS_KEY);}catch{/* nothing stored */}}

