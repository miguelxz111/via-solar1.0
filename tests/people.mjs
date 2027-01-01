import assert from 'node:assert/strict'
import {enterOrla,step,traffic,state as car,config,farolTrial,keys} from '../src/road.ts'
import {obstacle,blocked,clearDistrict,floorAt,places,at,interior} from '../src/district.ts'
import {avatar,walking as w,person,useCar,carPoint,interaction,useSeat,resetFoot,tickWalk,clearWalk} from '../src/walk.ts'
import {populate,people,tickPeople,protectWalkers} from '../src/pedestrians.ts'
import {readLook,randomLook,oniId,compatible,fields,presets,validated,outfit,saveLook} from '../src/look.ts'

const tick=(n=135)=>{for(let i=0;i<n;i++)step(1/120,false)}
const use=()=>useCar(car,people,traffic)
for(let i=0;i<6;i++){
 config.car=i;enterOrla()
 car.a=i*.81;car.v=3;assert.match(use(),/Pare/)
 car.v=0;const {x,z,a,travel}=car
 assert.equal(use(),'');assert.equal(w.mode,'exit')
 tick(48);use();assert.equal(w.mode,'exit')
 tick(90);assert.equal(w.mode,'foot')
 keys.add('up');tick(95);keys.clear()
 assert.deepEqual([car.x,car.z,car.a,car.travel],[x,z,a,travel])
 assert.equal(interaction(car).kind,'car')
 use();use();tick();assert.equal(w.mode,'drive')
}
// Força o uso de cada porta e bloqueia a passagem já com a animação em andamento.
for(let id=0;id<6;id++)for(const side of [-1,1]){
 config.car=id;enterOrla()
 car.a=.4
 const block=s=>{
  const {x,z}=carPoint(car,s*1.76,0)
  obstacle(x,z,.33,.44)
 }
 block(-side)
 assert.equal(use(),'');assert.equal(w.side,side)
 tick(42);block(side);tick()
 assert.equal(w.mode,'drive')
 clearDistrict();block(-side);use();tick()
 assert.equal(w.mode,'foot');assert.equal(w.side,side)
 assert.equal(use(),'');tick(48);block(side);tick()
 assert.equal(w.mode,'foot')
 clearDistrict();assert.equal(use(),'');tick()
 assert.equal(w.mode,'drive')
}
config.car=0;enterOrla()
const wall=side=>{
 const p=carPoint(car,side*1.82,0)
 obstacle(p.x,p.z,.3,2)
}
wall(-1);use();assert.equal(w.side,1)
wall(1);tick();assert.equal(w.mode,'drive')
assert.match(use(),/espaço/)
clearDistrict()
use();tick();use();wall(-1);tick()
assert.equal(w.mode,'foot');clearDistrict()
const path=[]
for(const hz of [30,60,120]){
 enterOrla();use();tick()
 w.z=1;w.x=1;w.run=true;w.yaw=-.79
 for(let j=0;j<2*hz;j++)tick(120/hz)
 path.push([avatar.x,avatar.z,avatar.a])
 assert.ok(avatar.z<28&&avatar.z>27)
}
assert.deepEqual(path[0],path[1]);assert.deepEqual(path[1],path[2])
clearWalk()
w.jump=true;tick(30);assert.ok(avatar.y>.5)
tick(60);assert.equal(avatar.y,floorAt(avatar.x,avatar.z));assert.ok(avatar.land>0)
tick(30);assert.ok(avatar.land<.1)
obstacle(avatar.x,avatar.z,4,4,2.6,2.17)
w.jump=true;tick(32);assert.ok(avatar.y<.29);clearDistrict()
assert.equal(floorAt(-54,49),.206)
assert.ok(blocked(-110,30))
for(const [i,s] of places.entries()){
 const q=at(s,0,3.81)
 w.yaw=s.face>0?0:Math.PI
 Object.assign(avatar,person(q.x,q.z));tickWalk(1/120,car,[],[])
 assert.equal(interior(avatar),i)
 assert.equal(interaction(car).kind,'order')
}
Object.assign(avatar,person(-60,57.33));tick()
assert.equal(interaction(car).kind,'sit')
useSeat();tick();assert.equal(w.seat,0)
assert.equal(interaction(car).kind,'stand')
useSeat();resetFoot();assert.equal(w.seat,-1)
for(const [i,count] of [16,28,44].entries()){
 populate(i);assert.equal(people.length,count);assert.equal(people.filter(n=>n.staff).length,6)
}
const origin=people.map(n=>[n.x,n.z])
for(let i=0;i<120*12;i++)tickPeople(car,[],1/120,true,i/120)
assert.ok(people.filter((n,i)=>Math.hypot(n.x-origin[i][0],n.z-origin[i][1])>2).length>=23)
assert.ok(people.every(p=>Number.isFinite(p.x+p.z+p.y+p.a)))
const p=people[9]
Object.assign(car,{x:p.x,z:p.z+2.4,a:0,v:84})
protectWalkers(car,p.x,p.z+3.1)
assert.equal(car.v,0);assert.equal(car.z,p.z+3.1)
farolTrial();assert.equal(people.length,0);assert.equal(w.mode,'drive')
for(const look of presets)assert.deepEqual(validated(look),look)
assert.deepEqual(validated({hair:-1,size:500,skin:'7',top:3.5}),presets[0])
assert.equal(presets.length,7)
assert.equal(new Set(presets.map(p=>p.id)).size,7)
assert.equal(fields.top[1].length,6)
for(let i=0;i<100;i++){
 const npc=randomLook(i)
 assert.notEqual(npc.id,oniId);assert.deepEqual(randomLook(i),npc)
 assert.deepEqual(validated(npc),npc)
}
const legacy={name:'Viajante',skin:6,hair:3,dye:1,top:2,shirt:8,legs:1,pants:7,shoes:0,extra:2,size:0,build:2}
assert.deepEqual(readLook(JSON.stringify({version:1,look:legacy})),{...presets[5],...legacy})
for(const raw of [null,'invalid','{}','{"version":2}'])assert.deepEqual(readLook(raw),presets[0])
const oni=presets[6]
assert.equal(oni.id,oniId)
assert.deepEqual(Object.keys(fields).filter(k=>compatible(oni,k)),['armor','alloy'])
assert.deepEqual(validated({...oni,top:3,skin:5,armor:-1,alloy:9}),oni)
const saved=new Map([['solar-profile','previous']])
Object.defineProperty(globalThis,'localStorage',{value:{setItem:(k,v)=>saved.set(k,v)}})
outfit.draft={...presets[3]};assert.ok(saveLook())
assert.equal(saved.get('solar-profile'),'previous')
assert.equal(JSON.parse(saved.get('solar-avatar')).look.name,'Rali')
outfit.draft={...oni,armor:2,alloy:1}
assert.equal(outfit.saved.name,'Rali')
assert.ok(saveLook())
assert.deepEqual(readLook(saved.get('solar-avatar')),outfit.draft)
outfit.draft.armor=3
assert.equal(outfit.saved.armor,2)
assert.equal(saved.get('solar-profile'),'previous')
console.log('Orla a pé · seis carros, transições, obstáculos, câmera relativa, pisos, lojas, NPCs, perfis e 30/60/120 Hz OK')
