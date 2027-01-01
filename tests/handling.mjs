import assert from 'node:assert/strict'
import * as g from '../src/road.ts'
import {display,remember,clearMotion} from '../src/motion.ts'
import {mastered} from '../src/rota.ts'

const dt=1/120
const neutral={steer:0,gas:0,brake:0,hand:false}
const brake={...neutral,brake:1}
const stop=(id,weather,s)=>{
 g.mapChange(id,weather)
 const c=g.vehicle(0,s)
 c.v=15
 let ticks=0
 while(c.v>0&&ticks++<500)g.integrate(c,brake,dt,true)
 assert.equal(c.v,0)
 assert.equal(c.hit,0)
 assert(Math.abs(g.slope(c.x,c.z,c.a))<.0001)
 return [c.travel,ticks*dt]
}
const stops=[stop(0,0,260),stop(0,2,260),stop(3,5,267),stop(3,5,358)]
console.log('Solar GT 54–0 km/h · metros e segundos · seco, molhado, neve e gelo',stops)
for(let i=1;i<4;i++)assert(stops[i][0]>stops[i-1][0]&&stops[i][1]>stops[i-1][1])
for(const action of [{gas:1},{brake:.33},{steer:.065}]){
 const c=g.vehicle(0,309)
 c.v=24
 let split=false
 for(let i=0;i<190;i++){
  g.integrate(c,{...neutral,...action},dt,true)
  if(c.frontGrip<c.rearGrip-.01)split=true
 }
 assert(split&&c.ice>.75)
}
function manoeuvre(hz){
 g.mapChange(0)
 clearMotion()
 const c=g.vehicle(0,260)
 c.v=20
 let peak=0,sliding=0,tick=0
 for(let frame=1;frame<=hz*3;frame++){
  while(tick<Math.floor(frame*120/hz)){
   remember(c)
   const hand=tick>=20&&tick<65
   g.integrate(c,{...neutral,gas:tick<20?.7:0,steer:hand?.46:tick<114?-.32:0,hand},dt,true)
   if(c.sliding)sliding++
   peak=Math.max(peak,c.drift);tick++
  }
  display(c,(frame*120/hz)%1)
 }
 assert(!c.hit&&peak>.3&&sliding>20&&!c.sliding&&Math.abs(c.slip)<.04)
 return [c.x,c.z,c.a,c.v,c.yaw,peak]
}
const baseline=manoeuvre(30)
for(const hz of [60,90,120,144,240])assert.deepEqual(manoeuvre(hz),baseline)

// Confere se os sinais de derrapagem de cada eixo acompanham a manobra, em qualquer taxa de quadros.
for(let id=0;id<g.cars.length;id++){
 const c=g.vehicle(id,260)
 c.v=22
 for(let i=0;i<20;i++)g.integrate(c,neutral,dt,true)
 assert.equal(c.frontSkid+c.rearSkid,0)
 assert.equal(c.spin,c.rearSpin)
 for(let i=0;i<29;i++)g.integrate(c,{...neutral,hand:true},dt,true)
 assert(c.rearSkid>.75&&c.frontSkid===0)
 const {spin,rearSpin}=c
 g.integrate(c,{...neutral,hand:true},dt,true)
 assert(Math.abs(rearSpin-c.rearSpin)<.01*Math.abs(spin-c.spin))
 for(let i=0;i<120;i++)g.integrate(c,neutral,dt,true)
 assert(c.rearSkid<.001)
}

for(const map of [0,1,2,3]){
 g.mapChange(map)
 for(const side of [-1,1])for(const angle of [.18,.56,1.1,Math.PI/2]){
  const car=g.vehicle(5,250)
  car.v=g.cars[5].top/3.6*1.13;car.a+=side*angle
  for(let i=0;i<120;i++){
   g.integrate(car,neutral,dt,true)
   assert(g.clearance(car.x,car.z)>0,'Saiu da estrada em '+map)
  }
  assert(car.hit>0&&g.groundSpeed(car)<124)
  assert(car.wallHit===car.hit&&Number.isFinite(car.hitX+car.hitZ))
 }
}
// Atinge a divisória fina na curva dos dois lados.
g.mapChange(0)
for(const direction of [1,-1]){
 const s=2140,c=g.vehicle(5,s,g.track.width+.6-direction*4.1)
 c.v=g.cars[5].top/3.6*1.13;c.a+=direction*Math.PI/2
 for(let i=0;i<24;i++){
  g.integrate(c,neutral,dt,true)
  const p=g.route(g.nearest(c.x,c.z))
  const lane=(c.x-p.x)*Math.cos(p.a)+(c.z-p.z)*Math.sin(p.a)
  assert((lane-g.track.width-.6)*direction<0)
 }
 assert(c.hit>0)
}
g.farolTrial()
g.race.count=0
Object.assign(g.state,g.gates[5])
g.pass();g.reset()
assert.equal(g.player.gate,0)
assert(!g.race.done&&g.player.progress<1)
assert(!mastered('gelo',1,1,0,120,120))
assert(!mastered('gelo',1,0,1,120,120))
assert(!mastered('lago',1,0,0,161,75))
assert(mastered('lago',2,0,0,151,75))
console.log('OK • Aderência por eixo, drift, cadência, barreiras, divisória e metas da Rota Solar')
