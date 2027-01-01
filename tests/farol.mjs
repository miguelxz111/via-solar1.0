import assert from 'node:assert/strict'
import * as g from '../src/road.ts'
import {orlaClearance} from '../src/orla.ts'

// O piloto de teste segue a pista só pelos controles do carro, sem pular portões nem reposicionar.
export function drive(g,pace=.90){
 const {state:c,player:p,analog}=g
 const look=4+c.v*.39,t=g.course(p.d+look)
 const diff=g.angle(Math.atan2(t.x-c.x,c.z-t.z)-c.a)
 const demand=Math.atan(2*g.cars[c.spec].base*Math.sin(diff)/look)
 analog.steer=g.clamp((demand*1.12+.115*diff-.025*c.yaw)/g.lock(c.v),-1,1)
 let goal=31
 for(let i=0;i<=65;i+=2){
  const k=Math.abs(g.course(p.d+i).k)
  if(k>.001)goal=Math.min(goal,Math.sqrt(10/k+Math.max(0,i-5)*22))
 }
 analog.gas=g.clamp((goal*pace-c.v)*.95)
 analog.brake=g.clamp((c.v-goal*pace)*.6)
}
if(import.meta.main){
 g.enterOrla()
 assert.equal(g.traffic.length,8)
 g.farolTrial()
 assert.equal(g.traffic.length,0)
 for(const p of g.path)assert(orlaClearance(p.x,p.z)>2)
 const c=g.state
 for(let i=0;i<120*135&&!g.race.done;i++){
  if(i%4===0)drive(g)
  g.step(1/120,false)
 }
 console.log({time:g.player.finish,sectors:g.sectors.times,d:g.player.progress,hits:c.hit,len:g.lap,gates:g.player.gate,ghost:g.bestRun.length})
 assert(g.race.done)
 assert.equal(g.player.gate,2*g.gates.length)
 assert(g.player.finish>=75&&g.player.finish<=100)
 assert.equal(c.hit,0)
 assert.equal(g.sectors.times.length,3)
 assert(Math.abs(g.sectors.times.reduce((a,b)=>a+b)-g.player.finish)<1e-6)
 assert(g.bestRun.at(-1)[0]>g.player.finish-.08)
 const saved=g.bestRun,times=g.player.times.slice()
 g.begin()
 g.loadGhost(saved,times)
 assert.equal(g.ghost.length,saved.length)
 assert.equal(g.player.gate,0)
 g.enterOrla()
 assert.equal(g.traffic.length,8)
 assert.equal(g.ghost.length,0)
}
