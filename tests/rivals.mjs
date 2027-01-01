import * as g from '../src/road.ts'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const records=[],pace=[]
for(let skill=0;skill<4;skill++){
 let times=[],passes=0,errors=0,stops=0
 for(let map=0;map<g.maps.length;map++)for(let n=0;n<9;n++){
  const variant=[0,0,0,1,1,2,2,3,3][n],seed=197*n+671
  g.mapChange(map,n===2?3:undefined,undefined,variant)
  const reverse=n%2===1
  Object.assign(g.config,{mode:1,laps:1,car:n===2?5:0,rivals:n===2?15:5,skill,reverse,seed})
  g.begin()
  for(let i=0;i<120*550&&g.bots.some(o=>!o.finish);i++)g.step(1/120,false)
  for(const p of g.bots){
   if(!p.finish)console.log('DNF',skill,map,n,p.name,p.gate,p.d,p.stops)
   times.push(p.finish/g.lap*1000)
   passes+=p.passes;errors+=p.errors;stops+=p.stops
   records.push([map,variant,skill,seed,reverse,g.lap,p.name,p.finish.toFixed(3),p.passes,p.errors,p.stops])
  }
 }
 console.log({skill,finished:times.filter(Boolean).length,secondsPerKm:(times.reduce((a,b)=>a+b,0)/times.length).toFixed(2),passes,errors,stops})
 assert(passes&&errors)
 pace.push(times.reduce((a,b)=>a+b,0)/times.length)
 if(skill)assert(pace[skill]<pace[skill-1]*.96,'O nível seguinte deve ser pelo menos 4% mais rápido na média')
}
if(process.argv[2])writeFileSync(process.argv[2],['map,variant,skill,seed,reverse,metres,name,time,passes,errors,resets',...records.map(row=>row.join(','))].join('\n'))
assert(records.every(r=>+r[7]>0))
