import assert from 'node:assert/strict'
import * as g from '../src/road.ts'
g.setTrack(0)
const dt=1/120,targets=[3.16,2.10,4.34,2.85,3.42,1.78]
for(const [id,spec] of g.cars.entries()){
 const c=g.vehicle(id,55),pedals={steer:0,gas:1,brake:0,hand:false}
 let t=0,hundred=0
 while(c.v*3.6<spec.top-.01&&c.travel<1820){
  g.integrate(c,pedals,dt,true)
  t+=dt
  if(!hundred&&c.v>=100/3.6)hundred=t
 }
 const vmax=c.v*3.6,metres=c.travel
 pedals.gas=0;pedals.brake=1
 while(c.v>0&&t<100){g.integrate(c,pedals,dt,true);t+=dt}
 console.log(spec.name,hundred.toFixed(2),vmax.toFixed(1),Math.round(metres),Math.round(c.travel-metres))
 if(!process.env.TUNE){
  assert(Math.abs(hundred-targets[id])<.08)
  assert(Math.abs(vmax-spec.top)<.1)
  const expectedStop=(spec.top/3.6)**2/(2*1.49*spec.brakes)
  assert(c.v===0&&Math.abs(c.travel-metres-expectedStop)<1)
 }

 const boosted=g.vehicle(id,350)
 boosted.v=spec.top/3.6
 const nitro={steer:0,gas:1,brake:0,hand:false,boost:true}
 let peak=0
 for(let i=0;i<120*4.5;i++){
  g.integrate(boosted,nitro,dt,true)
  peak=Math.max(peak,g.groundSpeed(boosted)*3.6)
 }
 assert(peak>spec.top*1.1&&peak<=spec.top*1.13+.01)
 nitro.boost=false
 const before=g.groundSpeed(boosted)
 g.integrate(boosted,nitro,dt,true)
 assert(before-g.groundSpeed(boosted)<.5)
 const stopFrom=boosted.travel
 nitro.gas=0;nitro.brake=1
 for(let i=0;i<120*10&&boosted.v>0;i++)g.integrate(boosted,nitro,dt,true)
 assert.equal(boosted.v,0)
 console.log('  Nitro com partida lançada:',peak.toFixed(1),'km/h, frenagem',Math.round(boosted.travel-stopFrom),'m')
}
for(const side of [-1,1]){
 const c=g.vehicle(5,480);c.v=114;c.a=side*1.3
 let hit=false
 for(let j=0;j<180;j++){
  g.integrate(c,{gas:0,brake:0,hand:false,steer:0},dt,true)
  if(c.impact)hit=true
  assert(Math.abs(c.x)<10)
 }
 assert(hit)
}
console.log('OK • impacto acima de 400 km/h nos dois lados')
