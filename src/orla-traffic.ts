import {people,protectWalkers} from './pedestrians.ts'
import {foot,avatar} from './walk.ts'
import {orlaLanes,orlaJunction,orlaGreen,type OrlaAxis} from './orla.ts'
import {angle,clamp} from './tracks.ts'
import {cars,integrate,lock,vehicle,type Car,type Input} from './vehicle.ts'

const lane=3.25
const routes=orlaLanes.map(road=>{
 const point=(d:number)=>road.point(d,lane)
 const {length}=road
 for(let d=0;d<length;d++){
  const p=road.point(d)
  if(Math.hypot(p.x-orlaJunction.x,p.z-orlaJunction.z)<.6){
   const axis:OrlaAxis=Math.abs(Math.sin(p.a))>.5?'east-west':'north-south'
   return {length,point,signal:{axis,stop:d-orlaJunction.stopLine}}
  }
 }
 return {length,point,signal:null}
})
const departures=[[0,.919],[6,.37],[8,.24],[10,.66],[2,.55],[3,.965],[4,.36],[5,.61]]

export type OrlaDriver={car:Car,route:typeof routes[number],d:number,delay:number,cruise:number,
 intent:number,stuck:number,controls:Input}
export function orlaDriver(car:Car,index:number):OrlaDriver{
 const [routeIndex,fraction]=departures[index]
 const route=routes[routeIndex],d=route.length*fraction
 Object.assign(car,route.point(d),{v:6+index%3})
 return {car,route,d,delay:index*.012,cruise:9.2+(index*3%7)*.55,
  intent:0,stuck:0,controls:{steer:0,gas:0,brake:0,hand:false}}
}

function plan(driver:OrlaDriver,carsNearby:Car[],clock:number){
 const {car,route,controls}=driver
 let nearest=Infinity
 const previous=driver.d
 for(let offset=-8;offset<=10;offset++){
  const p=route.point(previous+offset),error=(p.x-car.x)**2+(p.z-car.z)**2
  if(error<nearest){nearest=error;driver.d=previous+offset}
 }
 const center=route.point(driver.d)
 driver.d+=clamp((car.x-center.x)*Math.sin(center.a)-(car.z-center.z)*Math.cos(center.a),-.6,.6)
 const v=Math.max(0,car.v),look=5.4+v*.34
 const target=route.point(driver.d+look)
 const diff=angle(Math.atan2(target.x-car.x,car.z-target.z)-car.a)
 const demand=Math.atan(2*cars[car.spec].base*Math.sin(diff)/look)
 controls.steer=clamp((demand*1.15+.13*diff-.035*car.yaw)/lock(v),-1,1)
 let goal=driver.cruise
 for(let ahead=0;ahead<=16;ahead+=4){
  const bend=Math.abs(route.point(driver.d+ahead).k)
  if(bend)goal=Math.min(goal,Math.sqrt(4.6/bend+5*ahead))
 }
 if(Math.abs(diff)>.42)goal=Math.min(goal,5.5)
 if(route.signal&&!orlaGreen(route.signal.axis,clock)){
  const delta=(route.signal.stop-driver.d%route.length+route.length)%route.length
  if(delta<34)goal=Math.min(goal,Math.sqrt(4.8*Math.max(0,delta-1.1)))
  else if(delta>route.length-2)goal=0
 }
 for(let ahead=2;ahead<=27;ahead+=2.5){
  const p=route.point(driver.d+ahead)
  for(let i=foot()?-1:0;i<people.length;i++){
   const n=i<0?avatar:people[i]
   if((n.x-p.x)**2+(n.z-p.z)**2<4.4)goal=Math.min(goal,Math.sqrt(7*Math.max(0,ahead-5)))
  }
  for(const other of carsNearby){
   if(other===car||Math.abs(other.x-p.x)>5||Math.abs(other.z-p.z)>5)continue
   const x=other.x-p.x,z=other.z-p.z
   const distance=Math.hypot(x,z)
   const sameWay=Math.cos(other.a-p.a)>.76
   if(distance<2.85){
    const speed=sameWay?Math.max(0,other.v):0
    goal=Math.min(goal,Math.max(0,speed+(ahead-7-v*.5)*1.15))
   }
  }
 }
 driver.intent=goal
 controls.gas=clamp((goal-v)*.72)*.75
 controls.brake=clamp((v-goal)*.56)
}

export function updateOrlaTraffic(drivers:OrlaDriver[],player:Car,dt:number,clock:number){
 const focus=foot()?avatar:player
 const nearby=[player,...drivers.map(p=>p.car)]
 for(const driver of drivers){
  driver.delay-=dt
  if(driver.delay<=0){plan(driver,nearby,clock);driver.delay+=.1}
  const {x,z}=driver.car
  integrate(driver.car,driver.controls,dt)
  protectWalkers(driver.car,x,z)
  if(driver.intent>2&&driver.car.v<.7)driver.stuck+=dt
  else driver.stuck=0
  if(driver.stuck<6)continue
  // Só reposiciona um carro preso se ele estiver longe do jogador e houver outro ponto livre e distante.
  if(Math.hypot(driver.car.x-focus.x,driver.car.z-focus.z)<65)continue
  for(let i=0;i<10;i++){
   const d=driver.d+30+i*driver.route.length/10,p=driver.route.point(d)
   if(Math.hypot(p.x-focus.x,p.z-focus.z)<85)continue
   const forward=(p.x-focus.x)*Math.sin(focus.a)-(p.z-focus.z)*Math.cos(focus.a)
   if(forward>0&&Math.hypot(p.x-focus.x,p.z-focus.z)<175)continue
   if(nearby.some(c=>Math.hypot(c.x-p.x,c.z-p.z)<14))continue
   Object.assign(driver.car,vehicle(driver.car.id),p,{v:6})
   driver.d=d;driver.stuck=0;driver.delay=0
   break
  }
 }
}
