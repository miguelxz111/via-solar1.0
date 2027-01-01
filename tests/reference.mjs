import * as g from '../src/road.ts'
import assert from 'node:assert/strict'
// O piloto de teste mira no centro da pista e olha cerca de 700 m à frente para frear.
// Nas retas livres, acelera e usa nitro.
for(const map of [0,1,2]){
 for(const v of [0,1,2,3])for(const reverse of [false,true]){
  g.mapChange(map,undefined,undefined,v)
  Object.assign(g.config,{car:0,skill:3,rivals:0,laps:1,mode:1,reverse,seed:671})
  g.begin()
  const c=g.state
  let hits=0
  for(let j=0;j<120*520&&!g.race.done;j++){
   if(j%4===0){
    const speed=c.v,d=g.player.d,look=5+speed*.47,p=g.course(d+look)
    const da=g.angle(Math.atan2(p.x-c.x,c.z-p.z)-c.a)
    g.analog.steer=g.clamp((Math.atan(5.72*Math.sin(da)/look)*1.07+.14*da-c.yaw*.027)/g.lock(speed),-1,1)
    let goal=98
    for(let i=0;i<710;i+=5){
     const curve=Math.abs(g.course(d+i).k)
     if(curve)goal=Math.min(goal,Math.sqrt((10.4/curve+Math.max(0,i-speed*.22-6)*25)*(map===1?.76:1)))
    }
    g.analog.gas=g.clamp(goal-speed)
    g.analog.boost=goal>70&&speed>15
    g.analog.brake=g.clamp((speed-goal)*.7)
   }
   g.step(1/120,false)
   if(c.impact>.01)hits++
  }
  console.log(g.maps[map],v,reverse?'inverso':'normal',g.race.time.toFixed(2),g.player.gate,g.gates.length,'impact frames',hits)
  assert(g.race.done)
 }
}