import assert from 'node:assert/strict'
import * as game from '../src/road.ts'
import {cars,derive,preset,requestPower,installed,slots,restoreTunes,snapshot,validate,original,names} from '../src/tuning.ts'

const stock=JSON.stringify(cars),dt=1/120
game.mapChange(0,0)
for(const id of cars.keys()){
 const base=game.bench(id)
 const target=cars[id].hp+126
 const tuned=derive(id,requestPower(id,{...original,brakes:2},target))
 assert.equal(tuned.spec.hp,target)
 assert.equal(tuned.t.brakes,2)
 assert(game.bench(id,tuned).two<base.two)
 for(const index of names.keys()){
  const setup=derive(id,preset(id,index))
  const run=game.bench(id,setup)
  const driver=game.vehicle(id,260)
  driver.setup=setup;driver.v=20
  let slide=0
  // Mede quanto tempo o carro leva para recuperar a aderência antes de chegar ao muro.
  for(let tick=0;tick<240;tick++){
   const hand=tick>=20&&tick<65
   game.integrate(driver,{gas:tick<20?.7:0,steer:hand?.46:tick<114?-.32:0,hand,brake:0},dt,true)
   slide=Math.max(slide,driver.drift)
  }
  assert(!driver.hit&&slide>.3&&!driver.sliding&&Math.abs(driver.slip)<.04)
  const reverse=game.vehicle(id,260)
  reverse.setup=setup
  for(let tick=0;tick<100;tick++)game.integrate(reverse,{gas:0,steer:0,hand:false,brake:1},dt,true)
  assert(reverse.v<0)
  assert(Object.values(run).every(v=>v>0&&Number.isFinite(v)))
  if(!index)assert.deepEqual(run,base)
  if(id===0&&[0,1,2,6].includes(index))console.log(names[index],setup.spec.hp,...Object.values(run).map(v=>v.toFixed(2)))
  if(index===6){
   assert(run.hundred<base.hundred&&run.two<base.two&&run.passing<base.passing)
   assert(run.stop100<base.stop100&&run.stop200<base.stop200)
   assert(run.peak>run.top&&run.top>base.top)
   const c=game.vehicle(id,300)
   c.setup=setup;c.a+=Math.PI/2;c.v=run.peak/3.6
   for(let i=0;i<50;i++)game.integrate(c,{gas:0,brake:0,steer:0,hand:false},dt,true)
   assert(c.hit>0&&Number.isFinite(c.v)&&Math.abs(c.x)<12)
  }
 }
}
assert.equal(JSON.stringify(cars),stock)
const measure=opts=>game.bench(0,derive(0,opts))
const short=measure({final:125}),long=measure({final:85})
assert(short.hundred<long.hundred&&short.top<long.top)
assert(measure({brakes:2}).stop100<measure({brakes:0}).stop100)
assert(measure({stage:3}).two<measure({stage:0}).two)
assert.equal(derive(0,{kit:2,tips:1,caliper:2}).signature,'')
assert.deepEqual(validate(5,{induction:1,pressure:10,g4:105,tips:2,exhaust:1,shift:1}),original)
assert.deepEqual(validate(0,{curve:NaN,boost:'900',hp:Infinity,cut:null}),original)
const engine=derive(0,preset(0,6))
assert(engine.spec.hp>=900&&engine.spec.hp<=1100)
installed[0]=engine
slots[0]=[{t:engine.t,name:'Teste',paint:'#345679',finish:1,rims:2}]
const saved=JSON.stringify(snapshot())
restoreTunes({version:1,vehicles:[]})
assert(!installed[0].signature)
restoreTunes(JSON.parse(saved))
assert.equal(installed[0].signature,engine.signature)
assert.equal(slots[0][0].name,'Teste')
assert(installed.slice(1).every(v=>!v.signature))
game.config.car=0
game.enterOrla()
assert.equal(game.state.setup,installed[0])
assert(game.traffic.every(v=>!v.car.setup))
game.reset()
assert.equal(game.state.setup,installed[0])
for(const equal of [true,false]){
 game.mapChange(3,5)
 Object.assign(game.config,{mode:1,nitro:false,equal,rivals:3,open:false,skill:3})
 game.begin()
 assert(game.bots.every(v=>v.car.setup===(equal?installed[0]:undefined)))
 game.reset()
 assert.equal(game.state.setup,installed[0])
 game.state.v=25
 game.integrate(game.state,{gas:1,boost:true,steer:0,brake:0,hand:false},dt,true)
 assert(!game.state.boosting)
}
function iceStop(tire){
 const c=game.vehicle(0)
 Object.assign(c,{setup:derive(0,{tire}),x:0,z:-301,v:14,a:Math.PI/2})
 for(let i=0;i<16;i++)game.integrate(c,{brake:1,gas:0,steer:0,hand:false},dt,true)
 assert(c.ice>.9)
 return c.v
}
assert(iceStop(4)<iceStop(2))
console.log('Oficina Solar · seis carros, acertos, recordes, freios, transmissão, gelo e rivais OK')
