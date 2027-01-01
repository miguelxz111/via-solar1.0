import {angle,clamp} from './tracks.ts'
import {orlaGreen} from './orla.ts'
import {at,blocked,floorAt,places,type Point} from './district.ts'
import {avatar,walking,person,foot,inCar,distanceTo,doorBusy} from './walk.ts'
import type {Car} from './vehicle.ts'

type Stop=Point & {wait:number,resource?:string,crossing?:boolean}
function stop(x:number,z:number,wait=0,crossing=false):Stop{return {x,z,wait,crossing}}
// Clientes entram pela porta, passam pela fila e voltam para a calçada.
function shopRoute(i:number):Stop[]{
 const s=places[i],p=(u:number,d:number,wait=0,resource?:string)=>({...at(s,u,d),wait,resource})
 return [p(-.65,-3.45),p(-.62,.7,0,'in'+i),p(-.76,2.2,1,'line'+i),p(-.84,4.04,3+i%3,'till'+i),
  p(.71,2.24),p(.62,-.87,0,'out'+i),p(.56,-3.83),p(4.5,-4.32,2),p(5.57,-1.68,3),p(5.62,-4.82)]
}
const routes=[
 shopRoute(0),shopRoute(1),
 [stop(-63,51.42),stop(-86,50.54,2),stop(-97,49),stop(-97,28),stop(-85,26),stop(-76,49)],
 [stop(-104,49),stop(-103.98,-35),stop(-102,-38,2),stop(-104,-22),stop(-104,62,2)],
 [stop(-42,36),stop(-19,36,0,true),stop(-18.3,15,3),stop(-18.7,36),stop(-41,36,0,true)],
 shopRoute(4),shopRoute(2),
 [stop(-63,10.6),stop(-61,15),stop(-54,16.5,1),stop(-44,16.8,2),stop(-49,20),stop(-67,20),stop(-69,16)],
 [stop(-43,26),stop(-43,48),stop(-51,51.5),stop(-43,51),stop(-40,23)],
 [stop(-95,-31,2),stop(-70,-30),stop(-61,-16),stop(-52,-12,2),stop(-61,-13),stop(-79,-28)],
 shopRoute(3),shopRoute(5),
 [stop(35,10.6),stop(57,10.6,0,true),stop(57,33,3),stop(57,10.6),stop(35,10.6,0,true),stop(35,42,2)],
 [stop(-46,20),stop(-64,20,2),stop(-69,19),stop(-69,45,3),stop(-63,46),stop(-48,46)],
 [stop(-61,53,4),stop(-60,51),stop(-54,51),stop(-53,53,5),stop(-50,51),stop(-62,51)],
 [stop(-90,23),stop(-103,26),stop(-104,-38,2),stop(-97,-29),stop(-104,26),stop(-90,30,1)]
]
const reservations=new Map<string,number>()
function actor(i:number){
 const staff=i<6,seated=i===6
 const j=i-7,route=routes[(Math.max(0,j))%routes.length]
 const k=Math.floor(Math.max(0,j)/routes.length)*2%route.length
 const p=staff?at(places[i],.88,6.65):seated?at(places[0],-4,3.47):route[k]
 const n=person(p.x,p.z,staff&&places[i].face>0?Math.PI:0)
 return {...n,i,home:0,job:staff?i:-1,rank:0,route,k:(k+1)%route.length,staff,seated,wait:0,stalled:0,delay:i*.005,dx:0,dz:0,
  pace:j%16===3?2.96:1.23+(i*7%11)*.041,phase:i*3.72,sit:+seated,resource:'',detail:false,dist:0}
}
export const people:ReturnType<typeof actor>[]=[]
// Os moradores ficam cadastrados aqui. Apenas os moradores ativos andam e reservam lugares na fila.
export const residents:typeof people=[]
export let populationRevision=0
const visitors:typeof people=[]
let lastX=Infinity,lastZ=Infinity
function seedResidents(){
 for(let i=0;i<45;i++)residents.push(actor(i))
 for(let area=1;area<=3;area++){
  const first=6+4*(area-1)
  for(let i=0;i<45;i++){
   const id=first+i%4,s=places[id],staff=i<4
   const n=actor(i+7)
   const side=i%2?1:-1
   const x=area===2?-95+(i%3)*1.55:s.x
   const z=area===1?(s.z<0?-13:14):area===2?-190:-196
   const route=i<12?shopRoute(id):area===2&&i%4===0?
    [stop(x,-225,1),stop(x,-180),stop(-136,-180+side,5),stop(x,-180),stop(x,-135,2)]:
    area===1&&i%7===0?[stop(264,-13),stop(264,13,1,true),stop(277,13),stop(264,13),stop(264,-13,1,true)]:
    [stop(s.x-8,z),stop(s.x+8,z,1),stop(s.x+8,z-s.face*5),stop(s.x-8,z-s.face*5,1)]
   let k=Math.floor(i/4)%route.length
   const p=staff?at(s,.88,6.65):i<12?route[i<8?0:7]:route[k]
   if(i<12)k=i<8?0:7
   let px=p.x,pz=p.z
   for(let t=0;t<45&&!staff;t++){
    if(!blocked(px,pz,.33)&&residents.every(o=>(o.x-px)**2+(o.z-pz)**2>.8))break
    px=p.x+Math.sin(i+t*2.4)*Math.sqrt(t+1);pz=p.z+Math.cos(i+t*2.4)*Math.sqrt(t+1)
   }
   Object.assign(n,person(px,pz,staff&&s.face>0?Math.PI:0),{i:residents.length,home:area,job:staff?id:-1,
    staff,route,k:(k+1)%route.length,phase:i*3.72})
   residents.push(n)
  }
 }
}
const grid=new Map<number,typeof people>()
const bucket=(x:number,z:number)=>Math.floor(x/5)*1024+Math.floor(z/5)
let refresh=0
function rebuild(){
 for(const list of grid.values())list.length=0
 for(const n of people){
  const b=bucket(n.x,n.z)
  if(!grid.has(b))grid.set(b,[])
  grid.get(b)!.push(n)
 }
}
export function populate(level:number,focus?:Point){
 if(level<0){
  people.length=residents.length=visitors.length=0;reservations.clear();grid.clear()
  lastX=Infinity;populationRevision++;return
 }
 const count=[16,28,44][level]
 if(!residents.length)seedResidents()
 if(focus&&count===people.length&&Math.abs(focus.x-lastX)+Math.abs(focus.z-lastZ)<9)return
 populationRevision++
 if(!focus){people.splice(0,people.length,...residents.slice(0,count));rebuild();return}
 lastX=focus.x;lastZ=focus.z
 visitors.length=0
 for(const n of residents){
  const d=distanceTo(focus,n)
  const retained=people.includes(n)
  if(!retained&&!n.staff&&d<1.7)continue
  n.rank=d-(retained?12:0)-(n.staff&&d<34?28:0)
  visitors.push(n)
 }
 visitors.sort((a,b)=>a.rank-b.rank||a.i-b.i)
 // Evita usar o mesmo modelo visual em dois moradores ativos quando os bairros se encontram.
 const used=new Set<number>()
 let kept=0
 for(const n of visitors){
  const slot=n.staff?-n.job-1:n.i%45
  if(used.has(slot))continue
  visitors[kept++]=n;used.add(slot)
  if(kept===count)break
 }
 visitors.length=kept
 for(const n of people)if(!visitors.includes(n)){
  if(n.resource)reservations.delete(n.resource)
  n.resource='';n.dx=n.dz=n.delay=0
 }
 people.splice(0,people.length,...visitors)
 rebuild()
}
function approaching(p:Point,c:Car){
 if(Math.abs(c.z-p.z)>31||Math.abs(c.x-p.x)>31)return false
 const t=clamp(((p.x-c.x)*Math.sin(c.a)-(p.z-c.z)*Math.cos(c.a))/Math.max(.1,c.v)/2)*2
 return Math.hypot(c.x+Math.sin(c.a)*c.v*t-p.x,c.z-Math.cos(c.a)*c.v*t-p.z)<12
}
function plan(n:typeof people[number],c:Car,drivers:{car:Car}[],time:number,horn:boolean){
 let p=n.route[n.k]
 if(distanceTo(p,n)<.29){
  n.wait=p.wait;n.k=(n.k+1)%n.route.length;p=n.route[n.k]
  if(n.wait)n.gesture=1.42
 }
 const d=distanceTo(p,n)||1
 let x=(p.x-n.x)/d,z=(p.z-n.z)/d,hold=n.wait>0
 if(!hold&&n.resource&&n.resource!==p.resource){
  reservations.delete(n.resource);n.resource=''
 }
 if(p.resource&&d<2&&!hold){
  const holder=reservations.get(p.resource)
  if(holder!==undefined&&holder!==n.i)hold=true
  else{reservations.set(p.resource,n.i);n.resource=p.resource}
 }
 if(p.crossing&&d>20){
  const cross=p.x===264?{x:p.x,z:0}:{x:p.x>0?46:-30,z:p.z}
  if((cross.x===46&&!orlaGreen('east-west',time))||approaching(cross,c)||drivers.some(o=>approaching(cross,o.car)))hold=true
 }
 function avoid(q:Point,dist:number){
  const dx=n.x-q.x,dz=n.z-q.z,l2=dx*dx+dz*dz
  if(l2>=dist*dist)return
  const l=Math.sqrt(l2)||.001,push=(dist-l)/dist*1.76/l
  x+=push*(dx-.51*dz);z+=push*(dz+.51*dx)
 }
 const cell=bucket(n.x,n.z)
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
  const list=grid.get(cell+1024*a+b)
  if(list)for(const other of list)if(other!==n)avoid(other,1.04)
 }
 if(foot()){
  avoid(avatar,1.28)
  if(distanceTo(avatar,n)<.92){
   const dx=n.x-avatar.x,dz=n.z-avatar.z
   x=dx*2.8-dz;z=dz*2.8+dx;hold=false
  }
 }
 if(doorBusy())avoid(walking.approach,2.4)
 avoid(c,3.45)
 for(const o of drivers)avoid(o.car,3.54)
 if((horn||Math.abs(c.v)>7)&&distanceTo(n,c)<13)n.gesture=.82
 if(!hold&&n.stalled>1.1){
  const side=n.i%2?1:-1
  if(n.stalled>3.5){n.k=(n.k+1)%n.route.length;n.stalled=0}
  else [x,z]=[-z*side,x*side]
 }
 const speed=hold?0:n.pace/Math.max(1,Math.hypot(x,z))
 n.dx=x*speed;n.dz=z*speed
}
export function tickPeople(c:Car,drivers:{car:Car}[],dt:number,horn:boolean,time:number){
 const focus=foot()?avatar:c
 refresh-=dt
 if(refresh<=0){refresh=.19;rebuild()}
 for(const n of people){
  n.gesture=Math.max(0,n.gesture-dt)
  if(n.staff||n.seated){
   const near=distanceTo(n,focus)<3.6
   const beat=(time+n.i*.89)%(3.7+.31*(n.i%3))
   if(near&&beat<1.48)n.gesture=Math.max(n.gesture,Math.min(1,beat*3)*(n.seated?.51:.91))
   continue
  }
  n.delay-=dt;n.wait=Math.max(0,n.wait-dt)
  if(n.delay<=0){
   n.delay=distanceTo(n,focus)<24?.081:.21
   plan(n,c,drivers,time,horn)
  }
  const nx=n.x+n.dx*dt,nz=n.z+n.dz*dt
  const free=(x:number,z:number)=>!blocked(x,z,.28,.15)&&!inCar(c,x,z,.41)&&
   !(foot()&&(x-avatar.x)**2+(z-avatar.z)**2<Math.min(.35,(n.x-avatar.x)**2+(n.z-avatar.z)**2))&&
   !drivers.some(o=>Math.abs(o.car.x-x)<4&&Math.abs(o.car.z-z)<4&&inCar(o.car,x,z,.38))
  const x=n.x,z=n.z
  if(n.dx&&free(nx,z))n.x=nx
  if(n.dz&&free(n.x,nz))n.z=nz
  const d=Math.hypot(n.x-x,n.z-z)
  n.v+=(d/dt-n.v)*dt*16
  if(n.dx||n.dz)n.stalled=d<.001?n.stalled+dt:Math.max(0,n.stalled-d*2)
  if(d>.00001){
   n.a+=angle(Math.atan2(n.x-x,z-n.z)-n.a)*dt*9
   n.y=floorAt(n.x,n.z);n.phase+=d*4.44
  }
 }
}
// Verifica o trecho percorrido pelo carro neste passo e para antes de avançar sobre um pedestre.
export function protectWalkers(c:Car,x:number,z:number){
 if(!people.length)return
 const dx=c.x-x,dz=c.z-z,d2=dx*dx+dz*dz
 if(!d2)return
 const co=Math.cos(c.a),sn=Math.sin(c.a)
 for(let i=foot()? -1:0;i<people.length;i++){
  const n=i<0?avatar:people[i]
  if(Math.abs(c.x-n.x)>5||Math.abs(c.z-n.z)>5)continue
  const f=clamp(((n.x-x)*dx+(n.z-z)*dz)/d2)
  const u=n.x-x-dx*f,v=n.z-z-dz*f
  if(Math.abs(u*co+v*sn)>1.37||Math.abs(u*sn-v*co)>2.77)continue
  if((n.x-c.x)**2+(n.z-c.z)**2>(n.x-x)**2+(n.z-z)**2)continue
  c.x=x;c.z=z;c.v=c.lat=0;n.gesture=.68
  break
 }
}
