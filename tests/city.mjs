import assert from 'node:assert/strict'
import {blocked,clearDistrict,obstacle,floorAt,places,at} from '../src/district.ts'
import {enterOrla,farolTrial,clearance,state,integrate,vehicle,cars} from '../src/road.ts'
import {people,populate,residents,tickPeople} from '../src/pedestrians.ts'
import {walking as w,avatar,person,interaction,tickWalk,useSeat} from '../src/walk.ts'
import {orlaStreets,zone} from '../src/orla.ts'
import {course,photos,pier,directions,exhibitions,exhibit,spots} from '../src/guide.ts'

enterOrla()
assert.equal(places.length,18)
assert.equal(new Set(places.map(p=>p.id)).size,18)
assert.equal(photos.length,6)
assert.equal(course.length,5)
assert(orlaStreets.reduce((d,s)=>d+s.length,0)>3600)
assert.equal(blocked(pier.x,pier.z),false)
assert(blocked(-145,-180))
assert(blocked(-130,-195))
assert(blocked(328,-90))
assert.equal(floorAt(230,-250),3.02)
for(const id of cars.keys())for(const [x,z,a,length] of [[110,0,Math.PI/2,180],[46,-72,0,190],[310,80,0,345],[-66,-180,Math.PI/2,365]]){
 const c=Object.assign(vehicle(id),{x,z,a,v:22})
 for(let j=0;j<1400&&Math.hypot(x-c.x,z-c.z)<length;j++)integrate(c,{gas:1,brake:0,steer:0,hand:false},1/120,true)
 assert(Math.hypot(x-c.x,z-c.z)>=length&&c.hit===0,cars[id].name)
}
for(const [level,count] of [16,28,44].entries()){
 for(const [i,s] of places.entries()){
  const p=at(s,0,3.8)
  populate(level,p)
  assert.equal(residents.length,180)
  assert.equal(people.length,count)
  assert.equal(new Set(people.map(n=>n.i)).size,count)
  assert(people.some(n=>n.job===i),s.id)
  assert.equal(zone(s.x,s.z),i<6?0:i<10?1:i<14?2:3)
  tickPeople(state,[],1/120,false,1)
  if(['aquario','galeria','horizonte'].includes(s.id))exhibitions.forEach(({u,d},index)=>{
   assert.equal(exhibit(i,at(s,u,d-.99)),index)
  })
 }
}
for(const driving of [true,false])for(const [i,s] of spots.entries()){
 w.goal=i
 const path=directions(state,state,driving)
 assert(path.length,s.name)
 assert(Math.hypot(path.at(-1).x-s.x,path.at(-1).z-s.z)<(driving?75:5),s.name)
}
clearDistrict()
obstacle(232,-21,7.4,7.4)
w.goal=7
const walk=directions(places[6],state,false)
assert(walk.length>=2)
w.mode='foot'
Object.assign(avatar,person(221,-23))
tickWalk(1/120,state,[],[])
assert.equal(interaction(state).kind,'sit')
useSeat()
assert.equal(interaction(state).kind,'stand')
useSeat()
Object.assign(avatar,person(232,-231.5))
Object.assign(w,{yaw:0,z:1,run:true,parcel:6})
for(let i=0;i<470;i++)tickWalk(1/120,state,[],[])
assert(avatar.y>3&&avatar.z< -248)
farolTrial()
assert(clearance(215,0)<0)
assert.equal(w.parcel,-1)
assert.equal(residents.length,0)
assert.equal(people.length,0)
console.log('Orla ampliada · ruas, moradores, lojas, rotas, banco, mirante e isolamento da prova OK')
