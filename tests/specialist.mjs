import assert from 'node:assert/strict'
import * as g from '../src/road.ts'
import {winterGrip} from '../src/winter.ts'

const dt=1/120
function start(options){
 g.mapChange(3,5,2,options.variant??0)
 Object.assign(g.config,{mode:1,laps:1,car:5,rivals:5,skill:3,open:false,traffic:0,equal:true,nitro:true,reverse:false,seed:92147},options)
 Object.assign(g.analog,{gas:0,brake:0,boost:false,steer:0})
 g.begin()
}

// Repete a volta com o mesmo esterço, uma vez freando para as curvas e outra de pé embaixo.
// O piloto de teste calcula a própria velocidade alvo sem usar a tabela dos rivais.
function reference(flatOut){
 start({rivals:0})
 const c=g.state
 for(let j=0;j<120*180&&!g.race.done;j++){
  if(j%4===0){
   const v=Math.max(0,c.v),d=g.player.d,look=5+v*.47,p=g.course(d+look)
   const err=g.angle(Math.atan2(p.x-c.x,c.z-p.z)-c.a)
   g.analog.steer=g.clamp((Math.atan(2*g.cars[5].base*Math.sin(err)/look)*1.08+.14*err-c.yaw*.027)/g.lock(v),-1,1)
   let limit=125
   for(let i=0;!flatOut&&i<620;i+=5){
    const q=g.course(d+i)
    if(!q.k)continue
    const grip=winterGrip(q.x,q.z,false)
    limit=Math.min(limit,Math.sqrt(9.81*1.26*grip*2.5/Math.abs(q.k)+2*14.8*grip*Math.max(0,i-8)))
   }
   g.analog.gas=g.clamp(limit-v)
   g.analog.brake=g.clamp((v-limit)*.65)
   g.analog.boost=flatOut||limit>v+10&&v>15&&v<100&&c.ice<.25
  }
  g.step(dt,false)
 }
 assert(g.race.done)
 assert(flatOut?c.hit>5:c.hit===0)
 return g.player.finish
}
function grid(options){
 start(options)
 g.player.abandoned=true
 const stats=g.bots.map(()=>({rail:0,following:0,peak:0,boost:0}))
 for(let j=0;j<120*360&&g.bots.some(o=>!o.finish&&!o.abandoned);j++){
  g.step(dt,false)
  for(const [i,o] of g.bots.entries()){
   if(o.finish)continue
   const s=stats[i]
   if(o.car.rubbing)s.rail+=dt
   if(o.following)s.following+=dt
   if(o.car.boosting)s.boost+=dt
   s.peak=Math.max(s.peak,o.car.v*3.6)
  }
 }
 for(const [i,o] of g.bots.entries()){
  assert(o.finish>0&&!o.abandoned&&o.gate===g.gates.length,JSON.stringify([options,o.name,o.gate,o.stops]))
  assert.equal(o.car.spec,g.config.equal?g.config.car:o.car.id)
  if(!g.config.nitro)assert.equal(stats[i].boost,0)
 }
 const winner=g.standings[0],s=stats[g.bots.indexOf(winner)]
 const splits=[1,2,3].map(i=>winner.times[Math.ceil(g.gates.length*i/3)-1])
 return {time:winner.finish,splits,stops:g.bots.reduce((n,o)=>n+o.stops,0),hits:winner.car.hit,...s}
}

const clean=reference(false),wall=reference(true)
const tiers=[0,1,2,3].map(skill=>grid({skill}).time)
const solo=grid({rivals:1})
const results=[92147,199191,253070,671,431].map(seed=>grid({seed}))
console.log('Misto alpino · referências, níveis e Especialista', {clean,wall,tiers,solo,grid:results[0]})
assert(tiers.every((t,i)=>!i||t<tiers[i-1]*.96))
assert(solo.time<clean&&solo.rail<2&&solo.stops===0)
assert(results.filter(r=>r.time<Math.min(clean,wall,103.72)&&r.rail<2&&r.stops===0).length>=4)
assert(results[0].boost>0&&results[0].peak>310)
assert.equal(tiers[3],results[0].time)

if(process.argv.includes('--all')){
 let races=0,stops=0
 for(const variant of [0,1,2,3])for(const reverse of [false,true])
 for(const car of [5,4,0])for(const equal of [true,false])for(const nitro of [false,true]){
  const race=grid({variant,reverse,car,equal,nitro})
  stops+=race.stops;races++
 }
 console.log('Vale do Gelo · corridas, chegadas e resets',races,races*5,stops)
}
