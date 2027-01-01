// Roda a simulação em Node 22.18 ou mais recente, sem abrir o jogo no navegador.
import assert from 'node:assert/strict'
import * as g from '../src/road.ts'
const dt=1/120,c=g.state
const drive=(time,...buttons)=>{
 g.keys.clear()
 for(const name of buttons)g.keys.add(name)
 for(let i=0;i<Math.round(time/dt);i++)g.step(dt,false)
}
g.mapChange(0)
assert(g.wet(130,0)&&!g.wet(132,10))
for(let i=0;i<12;i++){
 for(let j=0;j<735;j++)g.step(dt,true)
 const v=c.v
 drive(.15)
 assert(c.v>v-1&&g.onRoad(c.x,c.z))
}
// Passa por cima e por baixo do viaduto para conferir se o carro fica na pista certa.
g.config.traffic=0;g.free()
Object.assign(c,g.vehicle(),{x:-220,z:-750,a:Math.PI/2,v:36})
let peak=0
for(let i=0;i<1200;i++){g.step(dt,false);peak=Math.max(peak,c.lift)}
assert.equal(peak,9);assert(c.x>30)
Object.assign(c,g.vehicle(0,800),{v:33})
drive(2);assert.equal(c.lift,0);assert(c.z< -750)
Object.assign(c,g.vehicle(0,430));drive(3,'up','boost')
assert(c.boosting&&c.boost<1)
g.config.nitro=false;g.free();drive(.3,'up','boost');assert(!c.boosting)
g.config.nitro=true;g.free();g.reset()
const yaw=c.a
drive(.7,'right')
assert.equal(c.a,yaw);assert(c.steer>.4)
drive(.7);assert(Math.abs(c.steer)<.002)
Object.assign(c,g.vehicle())
drive(1.85,'up');assert(c.v>14)
drive(.39,'brake','left');assert(c.drift>.3)
drive(.73);assert(Math.abs(c.slip)<.06)
Object.assign(c,g.vehicle())
drive(1,'up');drive(.72,'down');assert.equal(c.v,0)
drive(.5,'down');assert(c.v<0)
Object.assign(c,g.vehicle())
Object.assign(c,g.vehicle(0,430),{a:1.3,v:54})
let hit=0
for(let i=0;i<120*9;i++){drive(dt,'up');hit=Math.max(hit,c.impact)}
assert(hit>.8&&Math.abs(c.x)<10)
g.reset();assert.equal(c.v,0)
assert(g.lock(50)<g.lock(15))
const a=g.vehicle(0,15),b=g.vehicle(2,19)
a.v=24;g.collide(a,b);assert(a.v<24&&b.v>0)
Object.assign(g.config,{mode:1,laps:1,rivals:0})
g.begin();Object.assign(c,g.gates[3],{v:10});g.pass();assert.equal(g.race.index,0)
g.reset();assert.equal(g.race.time,0)
console.log('OK • Direção, piloto automático, recuperação, freio, ré, impacto, colisão entre carros, ordem e reset')
// Completa a volta usando os comandos de acelerar, frear e esterçar do jogador.
function lapTest(id,mode,reverse,car){
 g.mapChange(id,undefined,undefined,1)
 Object.assign(g.config,{mode,reverse,laps:mode===4?2:1,rivals:0,car})
 g.begin()
 const round=g.race
 for(let i=0;i<120*1350&&!round.done;i++){
  const p=g.course(g.player.d+9),da=g.angle(Math.atan2(p.x-c.x,c.z-p.z)-c.a)
  g.analog.steer=g.clamp(Math.atan(2*g.cars[car].base*Math.sin(da)/9)/g.lock(c.v),-1,1)
  g.analog.gas=c.v<12?1:0
  g.analog.brake=c.v>13?.25:0
  g.step(dt,false)
 }
 assert(round.done,'Não completou '+g.maps[id]+' ponto '+g.player.gate)
 assert.equal(g.player.gate,g.gates.length*round.laps)
 if(mode===4)assert(g.bestRun.length>100&&g.ghost.length>100)
 console.log(g.maps[id],g.modes[mode],round.time.toFixed(2)+'s')
}
for(let i=0;i<6;i++)lapTest(i%3,i+1,!!(i%2),i)
assert(g.player.finish>0);g.lobby();assert.equal(g.player.finish,0)
g.begin();assert.equal(g.race.index,0);assert.equal(g.race.time,0)
console.log('OK • Seis carros, três mapas, seis tipos de prova, voltas, sentido inverso e fantasma')