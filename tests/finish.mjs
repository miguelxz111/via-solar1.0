import assert from 'node:assert/strict'
import * as g from '../src/road.ts'

const dt=1/120
const car=g.state
for (const reverse of [false,true]) {
 g.mapChange(0)
 Object.assign(g.config,{mode:2,reverse,rivals:0,laps:2,car:5})
 g.begin()
 g.race.count=0
 g.step(dt,false)
 const gate=g.gates[0]
 function place(metres,lift=0){
  Object.assign(car,{x:gate.x+Math.sin(gate.a)*metres,z:gate.z-Math.cos(gate.a)*metres,a:gate.a,v:112,lift})
  g.pass()
 }
 place(0)
 assert.equal(g.player.gate,0,'Teleportar para o arco não valida a passagem')
 place(1)
 place(-.25)
 assert.equal(g.player.gate,0,'O arco exige o sentido da prova')
 place(-.5,9)
 place(.5,9)
 assert.equal(g.player.gate,0,'Um nível elevado não conta como passagem na pista de baixo')
 place(-.5)
 place(.5)
 assert.equal(g.player.gate,1,'Um cruzamento rápido do plano deve contar')
 place(.8)
 assert.equal(g.player.gate,1,'O mesmo arco só conta uma vez')
 g.reset()
 assert.equal(g.player.gate,1)
 assert.equal(g.race.time,dt)
}

g.mapChange(0)
Object.assign(g.config,{mode:3,reverse:false,rivals:1,laps:10})
g.begin()
assert.equal(g.race.laps,1)
g.race.count=0
const [rival]=g.bots
for(let i=0;i<4;i++){
 rival.lastGateTime=g.race.time-43
 g.step(dt,false)
}
assert.equal(rival.recoveries,3)
assert.equal(rival.abandoned,true)
const length=g.race.length
for(let i=1;i<=g.gates.length;i++){
 const d=length*i/g.gates.length
 for(const offset of [-1.5,-.5]){
  Object.assign(car,g.course(d+offset),{v:112,lift:0})
  g.step(dt,false)
 }
}
assert(g.race.done)
assert(!g.race.active)
assert.equal(g.player.gate,g.gates.length)
assert.equal(g.race.position,1)
g.begin()
assert.equal(g.race.index,0)
assert.equal(g.race.time,0)
assert.equal(g.bots[0].abandoned,false)
console.log('OK • Cruzamento de arcos, sentido, níveis, recuperação, sprint e reinício')