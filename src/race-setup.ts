import {defaultTime,defaultWeather,variants,times,maps} from './tracks.ts'
import {cars} from './vehicle.ts'

export const championship=[
 {map:0,variant:0,time:2,weather:0,reverse:false},
 {map:2,variant:3,time:0,weather:4,reverse:true},
 {map:1,variant:2,time:3,weather:2,reverse:false}
]
export const difficulties=['Fácil','Normal','Difícil','Especialista']
type Selection={mode:number,map:number,variant:number,time:number,car:number,skill:number}
export type Cup={
 round:number,points:Record<string,number>,seed:number,car:number,skill:number,
 rivals:number,laps:number,equal:boolean,nitro:boolean
}

function index(value:number,length:number,fallback=0){
 return Number.isInteger(value)&&value>=0&&value<length?value:fallback
}

export function raceSetup(choice:Selection,saved:Cup|null,density:number){
 const {mode}=choice
 const cup=mode===6?saved:null
 const round=index(cup?.round??0,championship.length)
 const stage=mode===6?championship[round]:null
 const map=stage?.map??index(choice.map,maps.length)
 const solo=mode===0||mode===4||mode===5
 const traffic=mode===0?index(density,4,1):0
 return {
  map,round,solo,
  variant:stage?.variant??index(choice.variant,variants.length),
  time:stage?.time??index(choice.time,times.length,defaultTime[map]),
  weather:stage?.weather??defaultWeather[map],
  config:{
   mode,traffic,open:traffic>0,reverse:stage?.reverse??false,
   car:index(cup?.car??choice.car,cars.length),
   skill:index(cup?.skill??choice.skill,difficulties.length,1),
   rivals:solo?0:cup?.rivals??5,
   // O sprint termina no último arco, mas a chave dos recordes antigos usa duas voltas.
   laps:mode===1?1:cup?.laps??2,
   equal:cup?.equal??true,nitro:cup?.nitro??true
  }
 }
}
