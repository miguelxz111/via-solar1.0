import assert from 'node:assert/strict'
import * as g from '../src/road.ts'
import {clearMotion,display,remember,stick} from '../src/motion.ts'
import {winterGrip,winterSurface} from '../src/winter.ts'

const dt=1/120
g.mapChange(3)
assert.equal(g.track.weather,5)
assert.equal(g.track.time,2)
assert(!g.hasBridge()&&!g.tunnelAt(1000))
assert(g.onRoad(14,-239))
assert.equal(g.maps[3],'Vale do Gelo')
const pose=g.vehicle()
pose.a=Math.PI-.02
remember(pose)
pose.a=-Math.PI+.02;pose.spin=-1;pose.x=1
assert.equal(display(pose,.5).x,.5)
assert.equal(display(pose,.5).spin,-.5)
assert(Math.abs(display(pose,.5).a-Math.PI)<1e-6)
assert.equal(pose.x,1)
pose.x=50
assert.equal(display(pose,.5).x,50)
clearMotion()
assert.equal(display(pose,.3),pose)
assert.equal(stick(.1,.12),0)
assert.equal(stick(-1,.12),-1)
assert.equal(stick(1,.12),1)
assert(stick(.5,.12)>.25&&stick(.5,.12)<.43)

for(const p of g.path){
 const {snow,ice,asphalt}=winterSurface(p.x,p.z)
 assert(Math.abs(snow+ice+asphalt-1)<1e-8)
 assert(Math.min(snow,ice,asphalt)>=-1e-7)
 assert(Math.abs(g.slope(p.x,p.z,p.a))<.18)
}
const input={gas:0,brake:1,steer:0,hand:false}
function stop(s,id){
 const c=g.vehicle(id,s)
 c.v=15
 for(let i=0;c.v>0&&i<1200;i++)g.integrate(c,input,dt,true)
 assert.equal(c.v,0)
 return c.travel
}
for(const id of [0,2,4]){
 const [dry,snow,ice]=[548,267,358].map(s=>stop(s,id))
 console.log(g.cars[id].name,'54–0 km/h · asfalto, neve, gelo (m)',...[dry,snow,ice].map(n=>n.toFixed(2)))
 assert(snow>dry&&ice>snow)
}
assert(winterGrip(0,-300,true)>winterGrip(0,-300,false))
const slide=g.vehicle(0,255)
slide.v=22
for(let i=0;i<36;i++)g.integrate(slide,{...input,hand:true,steer:.42},dt,true)
const before=slide.handLock
g.integrate(slide,{...input,brake:0},dt,true)
assert(slide.handLock<before&&slide.handLock>.9)
for(let i=0;i<120;i++)g.integrate(slide,{...input,brake:0},dt,true)
assert(slide.handLock<.001&&Math.abs(slide.slip)<.1)

for(let variant=0;variant<4;variant++)for(const reverse of [false,true]){
 g.mapChange(3,5,2,variant)
 Object.assign(g.config,{mode:1,car:variant%2?2:4,skill:1,rivals:0,laps:1,reverse})
 g.begin()
 const c=g.state
 let reset=false,hits=0
 for(let j=0;j<120*480&&!g.race.done;j++){
  if(!reset&&g.race.index===3){
   g.reset();reset=true
   assert.equal(c.v,0)
   assert(g.onRoad(c.x,c.z))
   assert.equal(g.race.index,3)
  }
  if(j%4===0){
   const look=6+c.v*.45,p=g.course(g.player.d+look)
   const da=g.angle(Math.atan2(p.x-c.x,c.z-p.z)-c.a)
   g.analog.steer=g.clamp((Math.atan(2*g.cars[c.id].base*Math.sin(da)/look)*1.07+.14*da-c.yaw*.027)/g.lock(c.v),-1,1)
   let goal=48
   for(let d=0;d<270;d+=6){
    const q=g.course(g.player.d+d)
    if(q.k)goal=Math.min(goal,Math.sqrt(8.4*winterGrip(q.x,q.z,false)/Math.abs(q.k)+Math.max(0,d-17)*13))
   }
   g.analog.gas=g.clamp(goal-c.v)
   g.analog.brake=g.clamp((c.v-goal)*.7)
  }
  g.step(dt,false)
  if(c.impact>.01)hits++
 }
 assert(reset&&g.race.done)
 assert.equal(g.player.gate,g.gates.length)
 assert.equal(hits,0)
 console.log(g.variants[variant],reverse?'inverso':'normal',g.player.gate,'arcos',g.race.time.toFixed(2),'s')
}
