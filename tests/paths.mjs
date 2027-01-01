import * as g from '../src/road.ts'
import assert from 'node:assert/strict'
for(const map of [0,1,2,3])for(const [index,paths] of g.layouts.entries()){
 g.mapChange(map,undefined,undefined,index)
 const r=paths[map]
 let length=0
 for(let s=0;s<r.length;s++){
  const p=r[s],q=r[(s+1)%r.length]
  const d=Math.hypot(q.x-p.x,q.z-p.z)
  assert(d<=1.00001)
  length+=d
  assert(Math.abs(g.gap(g.nearest(p.x,p.z)-s))<.1)
  assert(g.clearance(p.x,p.z)>=g.track.width-.1)
 }
 if(index===0)console.log(g.maps[map],length.toFixed(1),'m')
}
for(const id of [0,1]){
 g.mapChange(id)
 Object.assign(g.config,{mode:1,car:0,rivals:0,reverse:false,laps:1})
 g.begin()
 let maxSide=0,hits=0
 const c=g.state
 const end=id===0?2500:3800
 while(g.race.time<200&&g.player.progress<end){
  const d=g.player.d+12
  const target=g.course(d,g.insideLane(d+(id===0?48:55))*(g.track.width+5)/10)
  const a=g.angle(Math.atan2(target.x-c.x,c.z-target.z)-c.a)
  g.analog.steer=g.clamp(Math.atan(5.72*Math.sin(a)/12)/g.lock(c.v),-1,1)
  g.analog.gas=c.v<21?1:0
  g.step(1/120,false)
  if(c.impact>0)hits++
  maxSide=Math.max(maxSide,g.player.side)
 }
 console.log('Via interna',id,g.player.progress.toFixed(1),g.player.gate,'arcos, impactos',hits)
 assert(maxSide>g.track.width+3&&g.player.progress>=end&&!hits)
}