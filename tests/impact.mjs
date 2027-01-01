import assert from 'node:assert/strict'
import * as g from '../src/road.ts'

const a=g.vehicle(),b=g.vehicle()
g.collide(a,b)
assert(Math.hypot(a.x-b.x,a.z-b.z)>1,'Carros sobrepostos precisam se separar')
assert.equal(a.hit+b.hit,0,'Separar carros imóveis não gera batida')

for(const heading of [0,Math.PI]){
 Object.assign(a,g.vehicle(0,30),{v:30})
 Object.assign(b,g.vehicle(0,34),{a:heading,v:heading?28:0})
 const energy=g.groundSpeed(a)**2+g.groundSpeed(b)**2
 g.collide(a,b)
 assert(a.v<30)
 assert(a.hit===1&&b.hit===1)
 assert(g.groundSpeed(a)**2+g.groundSpeed(b)**2<=energy)
 for(let i=0;i<10;i++)g.collide(a,b)
 assert.equal(a.hit,1,'Uma colisão não deve disparar impactos repetidos')
}
Object.assign(a,g.vehicle(0,30),{v:30,lift:9})
Object.assign(b,g.vehicle(0,34))
g.collide(a,b)
assert.equal(a.v,30)
assert.equal(b.hit,0)

const scrape=g.vehicle(0,350,8.9)
scrape.a=.045;scrape.v=45
g.integrate(scrape,{steer:0,gas:0,brake:0,hand:false},1/120,true)
assert(scrape.v>42,'Raspadas conservam a velocidade tangencial')
assert(scrape.contact&&!scrape.hit,'Contato leve não deve produzir batida forte')
for(const map of [0,3]){
 g.mapChange(map)
 for(const human of [true,false]){
  const c=g.vehicle(5,220,g.track.width-1.06)
  c.a=.04;c.v=55
  const input={steer:.2,gas:1,brake:0,hand:false,boost:true}
  for(let tick=0;tick<90;tick++){
   g.integrate(c,input,1/120,human)
   if(tick===12)assert(c.boosting&&c.v>52,'Uma raspada breve preserva o nitro e o embalo')
  }
  assert(!c.boosting&&c.v<45&&c.v>25,'Apoio prolongado na parede reduz velocidade aos poucos')
  input.steer=-.4
  for(let tick=0;tick<80;tick++)g.integrate(c,input,1/120,human)
  assert(c.boosting&&c.wallTime===0,'Liberar a parede devolve o nitro')
 }
}
console.log('OK • Raspada, batida frontal, traseira, sobreposição e níveis separados')
