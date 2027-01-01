import assert from 'node:assert/strict'
import * as game from '../src/road.ts'
import {clearDistrict,obstacle,sidewalk,wheelHeight} from '../src/district.ts'
import {orlaGreen,orlaJunction,orlaSpawn,orlaStreets} from '../src/orla.ts'

const dt=1/120
game.config.car=2
game.config.traffic=0
game.mapChange(1,3,3,2)
game.enterOrla()
assert.equal(game.track.orla,true)
assert.equal(game.state.id,2)
assert.equal(game.state.v,0)
assert.equal(game.traffic.length,8)
assert.equal(game.bots.length,0)
assert.equal(game.gates.length,0)
assert.equal(game.race.active,false)
assert.equal(game.race.count,0)
assert.equal(game.state.x,orlaSpawn.x)
assert.equal(game.state.z,orlaSpawn.z)

// Sobe e desce o meio-fio do estacionamento em frente às lojas.
const input={gas:.4,brake:0,steer:0,hand:false}
sidewalk(-41.3,33,1.5,29,.156)
assert.equal(wheelHeight(-41.3,30),.156)
assert.equal(wheelHeight(-44,30),0)
assert(game.clearance(-40,30)<0,'A calçada continua fora da pista de tráfego')
for(const id of game.cars.keys())for(const sign of [-1,1]){
 const car=Object.assign(game.vehicle(id),{x:-40-sign*8,z:30,a:sign*Math.PI/2,v:8})
 for(let i=0;i<2/dt&&(car.x+40)*sign<7;i++)game.integrate(car,input,dt,true)
 assert((car.x+40)*sign>=7,game.cars[id].name)
 assert.equal(car.hit,0)
 assert.equal(car.wallTime,0)
}
obstacle(-41.3,45,.24,.24)
const atLamp=Object.assign(game.vehicle(),{x:-48,z:45,a:Math.PI/2,v:15})
for(let i=0;i<1/dt;i++)game.integrate(atLamp,input,dt,true)
assert(atLamp.x< -42.3&&atLamp.hit>0)
clearDistrict()
assert.equal(wheelHeight(-41.3,30),0)

for(const street of orlaStreets){
 for(let d=0;d<street.length;d+=3){
  const point=street.point(d)
  assert(game.clearance(point.x,point.z)>=street.width-.02)
 }
}
game.analog.gas=.5
for(let i=0;i<6/dt&&game.state.z>6;i++)game.step(dt,false)
assert(game.state.z<=6)
assert.equal(game.state.hit,0)
game.analog.gas=0
game.reset()
assert.equal(game.state.z,orlaSpawn.z)
assert.equal(game.state.v,0)

const waited=new Set()
for(let i=0;i<300/dt;i++){
 game.step(dt,false)
 for(const {car} of game.traffic){
  assert(game.clearance(car.x,car.z)>1)
  if(car.v>.35)continue
  const x=Math.abs(car.x-orlaJunction.x),z=Math.abs(car.z-orlaJunction.z)
  if(x>=12&&x<15&&z<4&&!orlaGreen('east-west',game.clock))waited.add('east-west')
  if(z>=12&&z<15&&x<4&&!orlaGreen('north-south',game.clock))waited.add('north-south')
 }
}
assert.equal(waited.size,2)
for(const {car} of game.traffic){
 assert(car.travel>2000,'Cada veículo deve circular por várias voltas')
 assert.equal(car.hit,0)
}
assert.equal(game.race.time,0)

game.enterOrla()
const front=game.traffic[0].car
Object.assign(game.state,{x:front.x,z:front.z-14,a:front.a})
for(let i=0;i<12/dt;i++)game.step(dt,false)
assert(front.v<.4)
assert.equal(game.state.hit,0)

game.mapChange(1,2,3,0)
assert.equal(game.track.orla,false)
assert.equal(game.traffic.length,0)
game.config.mode=1
game.begin()
assert.equal(game.race.active,true)
assert(game.race.count>0&&game.gates.length>0)
console.log('OK • Orla Solar, saída do estacionamento, reset, tráfego, semáforos e transição para corrida')
