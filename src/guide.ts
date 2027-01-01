import {at,places,blocked,generation,type Point} from './district.ts'
import {orlaClearance,limits} from './orla.ts'
import {walking as w} from './walk.ts'

export const photos=[
 {name:'Farol listrado',x:-102,z:-26,tx:-104,tz:-48},
 {name:'Pórtico Solar',x:-55,z:24,tx:-55,tz:13},
 {name:'Fonte da praça',x:232,z:-13,tx:232,tz:-21},
 {name:'Veleiros',x:-138,z:-180,tx:-129,tz:-194},
 {name:'Cais da marina',x:-93,z:-170,tx:-93,tz:-188},
 {name:'Mirante',x:232,z:-226,tx:232,tz:-247}
]
export const pier={name:'Pescar no píer',x:-140,z:-180}
export const course=[
 {name:'Largo cultural',x:266,z:-196},{name:'Cinema',x:190,z:-207},
 {name:'Jardins',x:181,z:-229},{name:'Rampa',x:232,z:-233},
 {name:'Chegada no mirante',x:232,z:-254}
]
export const spots=[...places,...photos,pier,...course]
export const destination=(car:Point)=>w.goal===-1?{x:car.x,z:car.z,name:'Meu carro'}:spots[w.goal]??places[0]
export const isBusy=()=>w.parcel>=0||w.course>=0
export const exhibitions=[{u:-4,d:2.3},{u:-4,d:6.45},{u:4,d:4.4}]
export function exhibit(room:number,p:Point){
 const s=places[room]
 if(!s||!['aquario','horizonte','galeria','artesanato'].includes(s.id))return -1
 return exhibitions.findIndex(({u,d})=>{
  const q=at(s,u,d-.98)
  return Math.hypot(p.x-q.x,p.z-q.z)<1.55
 })
}

// Busca caminhos a partir do destino numa grade de 2 m. A busca é reaproveitada enquanto puder servir.
const stride=240,rows=204,size=stride*rows
const X=(i:number)=>i%stride*2-144,Z=(i:number)=>Math.floor(i/stride)*2-298
const cell=(x:number,z:number)=>Math.round((z+298)/2)*stride+Math.round((x+144)/2)
const grids=[new Uint8Array(size),new Uint8Array(size)]
const built=[-1,-1],next=new Int32Array(size),queue=new Int32Array(size)
let terrain=grids[0]
let version=-1,target=-1,last=-1,driving=false
let line:Point[]=[]
let prevGoal=-2
function prepare(drive:boolean){
 terrain=grids[+drive]
 if(built[+drive]!==generation){
  terrain.fill(0)
  for(let z=limits.north;z<=limits.south;z+=2)for(let x=-142;x<=limits.east;x+=2){
   if(drive?orlaClearance(x,z)>2:!blocked(x,z,.48))terrain[cell(x,z)]=1
  }
  built[+drive]=generation
 }
 version=generation;driving=drive;target=-1
}
function nearest(p:Point,requirePath=false){
 let best=-1,distance=Infinity
 const index=cell(p.x,p.z)
 for(let r=0;r<=36&&r*2<distance+2;r++){
  for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){
   if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue
   const i=index+dz*stride+dx
   if(!terrain[i]||requirePath&&!next[i])continue
   const d=Math.hypot(X(i)-p.x,Z(i)-p.z)
   if(d<distance){best=i;distance=d}
  }
 }
 return best
}
export function directions(p:Point,car:Point,drive:boolean){
 if(drive&&w.goal===-1)return []
 if(generation!==version||drive!==driving)prepare(drive)
 const s=places[w.goal]
 const end=prevGoal===w.goal&&target>=0&&w.goal!==-1?target:nearest(s?at(s,0,-2):destination(car))
 prevGoal=w.goal
 if(end<0)return []
 if(end!==target){
  target=end;last=-1;next.fill(0);queue[0]=end;next[end]=end
  let write=1
  const offsets=[1,-1,stride,-stride]
  for(let j=0;j<write;j++){
   const i=queue[j],x=X(i),z=Z(i)
   for(const d of offsets){
    const n=i+d
    if(!terrain[n]||next[n]||!drive&&blocked((x+X(n))/2,(z+Z(n))/2,.43))continue
    next[n]=i;queue[write++]=n
   }
  }
 }
 const start=nearest(p,true)
 if(start!==last){
  line=[];last=start
  let step=0
  for(let i=start;i>=0;i=next[i]){
   if(i===target||next[i]-i!==step)line.push({x:X(i),z:Z(i)})
   if(i===target)break
   step=next[i]-i
  }
 }
 return line
}
