import {describe,expect,it,beforeEach} from 'vitest';
import {mapAbilities,readMapExtras,clearMapExtras} from '../src/map-scene';
import {roadNodes} from '../src/domain/worldMap';
import {mapVillainStages} from '../src/domain/map-villain-content';

const store=new Map<string,string>();
beforeEach(()=>{store.clear();(globalThis as {localStorage?:unknown}).localStorage={getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>void store.set(k,v),removeItem:(k:string)=>void store.delete(k)};});

describe('map play layer',()=>{
 it('puts every ability on a road node, clear of the villains',()=>{
  for(const ability of mapAbilities){
   expect(roadNodes[ability.road]).toEqual(ability.at);
   for(const villain of mapVillainStages)expect(Math.hypot(villain.x-ability.at.x,villain.y-ability.at.y)).toBeGreaterThan(90);
  }
 });
 it('reads only valid sparkle records and survives broken ones',()=>{
  expect(readMapExtras(false)).toEqual({used:[],found:[],decor:false});
  store.set('material-workshop-mission.map-extras.v1','{"used":[0,0,9,"x",2],"found":"no","decor":1}');
  expect(readMapExtras(false)).toEqual({used:[0,2],found:[],decor:false});
  store.set('material-workshop-mission.map-extras.v1','not json');
  expect(readMapExtras(false)).toEqual({used:[],found:[],decor:false});
  clearMapExtras();expect(store.size).toBe(0);
 });
});
