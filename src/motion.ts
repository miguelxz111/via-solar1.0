import {angle,clamp} from './tracks.ts'
import type {Car} from './vehicle.ts'

const fields=['x','z','lift','spin','rearSpin','steer','v','lat','ax','yaw','pitch','roll','slip','drift','impact','travel','ice','snow','water','frontSkid','rearSkid'] as const

// Estas poses servem à renderização. Ao resetar, descarta a pose anterior para evitar um salto na imagem.
type Pair={old:Car,shown:Car}
let pairs=new WeakMap<Car,Pair>()
export function clearMotion(){pairs=new WeakMap()}
export function remember(car:Car,previous=car){
 let pair=pairs.get(car)
 if(!pair){
  pair={old:{...previous},shown:{...previous}}
  pairs.set(car,pair)
 }else{
  pair.old.a=previous.a
  for(const key of fields)pair.old[key]=previous[key]
 }
}
export function display(car:Car,t:number){
 const pair=pairs.get(car)
 if(!pair||t>=1)return car
 const {old,shown}=pair
 if(Math.abs(old.travel-car.travel)>6||(old.x-car.x)**2+(old.z-car.z)**2>36)return car
 Object.assign(shown,car)
 shown.a=old.a+angle(car.a-old.a)*t
 for(const key of fields)shown[key]=old[key]+(car[key]-old[key])*t
 return shown
}

export function stick(raw:number,dead:number){
 const x=clamp((Math.abs(raw)-dead)/(1-dead))
 return Math.sign(raw)*x*(.69+.31*x*x)
}
