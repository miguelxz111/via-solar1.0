import {benches,blocked,at,places,floorAt,interior,clearLine,type Point} from './district.ts'
import {bodyWidths,cars,groundSpeed,type Car} from './vehicle.ts'
import {angle,clamp} from './tracks.ts'

export function person(x=0,z=0,a=0){
 return {x,z,a,y:floorAt(x,z),v:0,phase:0,gesture:0,sit:0,jump:0,land:0}
}
export type Person=ReturnType<typeof person>
export const distanceTo=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
export function carPoint(c:Car,x:number,z:number){
 return {x:c.x+Math.cos(c.a)*x*bodyWidths[c.id]-Math.sin(c.a)*z*cars[c.id].base/2.86,
 z:c.z+Math.sin(c.a)*x*bodyWidths[c.id]+Math.cos(c.a)*z*cars[c.id].base/2.86}
}
export function inCar(c:Car,x:number,z:number,r=.33){
 const dx=x-c.x,dz=z-c.z
 return Math.abs(dx*Math.cos(c.a)+dz*Math.sin(c.a))<bodyWidths[c.id]+r&&
  Math.abs(dz*Math.cos(c.a)-dx*Math.sin(c.a))<2.33*cars[c.id].base/2.86+r
}
export const avatar=person(),previous=person()
export const walking={
 mode:'drive' as 'drive'|'exit'|'foot'|'enter',side:-1,t:0,vy:0,vx:0,vz:0,yaw:0,pitch:.24,zoom:3.65,
 jump:false,run:false,x:0,z:0,seat:-1,room:-1,goal:6,parcel:-1,meal:-1,course:-1,elapsed:0,message:'',sound:'',item:-1,duration:0,
 safe:{x:0,z:0},approach:{x:0,z:0}
}
export const foot=()=>walking.mode!=='drive'
export const doorBusy=()=>walking.mode==='exit'||walking.mode==='enter'
export function clearWalk(){
 Object.assign(walking,{x:0,z:0,run:false,jump:false,vx:0,vz:0})
}
export function resetWalk(){
 clearWalk()
 Object.assign(walking,{mode:'drive',t:0,vy:0,seat:-1,room:-1,goal:6,parcel:-1,meal:-1,course:-1,elapsed:0,message:'',sound:'',item:-1,duration:0})
 Object.assign(avatar,person());snapFoot()
}
export function snapFoot(){Object.assign(previous,avatar)}
type Driver={car:Car}
function passable(c:Car,side:number,people:Person[],traffic:Driver[]){
 const landing=carPoint(c,side*1.93,.135)
 const y=floorAt(landing.x,landing.z)
 if(y>.31||blocked(landing.x,landing.z,.33,y,1.92))return false
 for(let i=0;i<=5;i++){
  const q=i/5
  const p=carPoint(c,side*(1.03+q*1.04),-.06)
  // Confere o espaço que a porta percorre e onde o motorista vai pisar.
  for(const z of [-.41,.14,.57]){
   const o=carPoint(c,side*(1.03+q*1.04),z)
   if(blocked(o.x,o.z,.32,.13,1.92)||people.some(n=>distanceTo(n,o)<.59)||
    traffic.some(d=>inCar(d.car,o.x,o.z,.36)))return false
  }
  if(floorAt(p.x,p.z)>.33)return false
 }
 return true
}
export function canReach(c:Car){
 return [-1,1].some(s=>{
  const p=carPoint(c,s*1.93,.135)
  return distanceTo(p,avatar)<1.38&&clearLine(avatar,p,.31,.35)
 })
}
export function useCar(c:Car,people:Person[],traffic:Driver[]){
 const w=walking
 if(doorBusy())return ''
 if(groundSpeed(c)>.28)return 'Pare o carro para sair'
 const enter=w.mode==='foot'
 if(enter&&(w.seat>=0||w.vy>0||avatar.y>floorAt(avatar.x,avatar.z)+.05))return 'Fique de pé ao lado da porta'
 for(const side of [-1,1]){
  const p=carPoint(c,side*1.93,.135)
  if(enter&&(distanceTo(avatar,p)>1.38||!clearLine(avatar,p,.32,.35)))continue
  if(!passable(c,side,people,traffic))continue
  clearWalk()
  Object.assign(w,{side,mode:enter?'enter':'exit',t:0,yaw:enter?w.yaw:c.a,pitch:.24,sound:'door',vy:0})
  Object.assign(w.approach,p)
  Object.assign(c,{v:0,lat:0,yaw:0,ax:0,brake:0,gas:0,boosting:false,drift:0,frontSkid:0,rearSkid:0,
   impact:0,pitch:0,roll:0,rpm:930,slip:0,reverse:0,handLock:0,shift:0})
  if(!enter){
   Object.assign(avatar,person(p.x,p.z,c.a))
   Object.assign(w.safe,p)
  }
  snapFoot()
  return ''
 }
 return enter?'Aproxime-se de uma porta livre':'Sem espaço para abrir a porta'
}
export function resetFoot(){
 if(doorBusy())return
 const w=walking
 clearWalk()
 Object.assign(avatar,person(w.safe.x,w.safe.z,w.yaw))
 w.seat=-1;w.vy=0;w.room=interior(avatar);snapFoot()
}
export function tickWalk(dt:number,c:Car,people:Person[],traffic:Driver[]){
 const w=walking,p=avatar
 if(!foot())return
 snapFoot()
 if(doorBusy()){
  if(!passable(c,w.side,people,traffic)){
   w.mode=w.mode==='exit'?'drive':'foot';w.t=0;w.message='Porta bloqueada';return
  }
  w.t+=dt/1.08
  if(w.t>=1){
   w.mode=w.mode==='exit'?'foot':'drive';w.t=0;w.sound='door'
   clearWalk()
  }
  return
 }
 w.duration=Math.max(0,w.duration-dt)
 p.gesture=Math.max(0,p.gesture-dt)
 p.sit+=((w.seat>=0?1:0)-p.sit)*dt*12
 if(w.seat>=0){p.v=0;w.jump=false;return}
 const rate=1-Math.exp(-dt*18),speed=(w.run?5.3:2.3)/Math.max(1,Math.hypot(w.x,w.z))
 const a=w.yaw,co=Math.cos(a),sn=Math.sin(a)
 w.vx+=((w.x*co+w.z*sn)*speed-w.vx)*rate
 w.vz+=((w.x*sn-w.z*co)*speed-w.vz)*rate
 const ground=floorAt(p.x,p.z)
 if(w.jump&&p.y<=ground+.006&&w.vy<=0)w.vy=5.15
 w.jump=false
 const free=(x:number,z:number)=>{
  const y=floorAt(x,z)
  return y-p.y<=.25&&!blocked(x,z,.31,y,1.91+Math.max(0,p.y-y))&&!inCar(c,x,z)&&
    !traffic.some(o=>inCar(o.car,x,z))&&!people.some(n=>(n.x-x)**2+(n.z-z)**2<.305)
 }
 if(free(p.x+w.vx*dt,p.z))p.x+=w.vx*dt
 if(free(p.x,p.z+w.vz*dt))p.z+=w.vz*dt
 const floor=floorAt(p.x,p.z)
 w.vy-=15*dt
 const y=p.y+w.vy*dt
 if(w.vy>0&&blocked(p.x,p.z,.31,y+1.78,.13))w.vy=0
 else p.y=Math.max(floor,y)
 p.land*=Math.exp(-dt*12)
 if(p.y<=floor){if(w.vy< -2)p.land=Math.min(1,-w.vy/5);w.vy=0;p.y=floor}
 p.jump+=((p.y>floor+.04?1:0)-p.jump)*dt*18
 const d=distanceTo(p,previous)
 p.v+=(d/dt-p.v)*dt*21
 if(d>.0001)p.a+=angle(Math.atan2(p.x-previous.x,previous.z-p.z)-p.a)*dt*18
 const phase=p.phase
 p.phase+=d*(4.6-.28*p.v)
 w.room=interior(p)
 if(p.y<=floor+.01){
  if(Math.floor(phase/Math.PI)!==Math.floor(p.phase/Math.PI))w.sound=w.room>=0?'tile':p.x< -105&&Math.abs(p.z+180)<4?'wood':'step'
  if(!blocked(p.x,p.z,.57)&&!inCar(c,p.x,p.z,.6)&&!traffic.some(o=>inCar(o.car,p.x,p.z,2)))Object.assign(w.safe,{x:p.x,z:p.z})
 }
}
export function interaction(c:Car){
 if(doorBusy())return null
 if(!foot())return groundSpeed(c)<.29?{kind:'car',text:'Sair do carro'}:null
 const w=walking
 if(w.seat>=0)return {kind:'stand',text:'Levantar'}
 if(canReach(c))return {kind:'car',text:'Entrar no '+cars[c.id].name}
 const s=places[w.room]
 if(!s){
  if(benches.some(p=>distanceTo(avatar,p)<1.48))return {kind:'sit',text:'Sentar no banco'}
  return null
 }
 if(avatar.y>floorAt(avatar.x,avatar.z)+.055)return null
 const q=at(s,0,4.65)
 const toward=(q.x-avatar.x)*Math.sin(w.yaw)-(q.z-avatar.z)*Math.cos(w.yaw)
 if(toward>-.5&&distanceTo(q,avatar)<2.32&&clearLine(avatar,q))return {kind:'order',text:s.action}
 if(w.room===4){
  for(const u of [-4,4])for(const d of [2.6,6.43]){
   const item=at(s,u,d-.6)
   if(distanceTo(avatar,item)<1.75&&clearLine(avatar,item))return {kind:'inspect',text:'Examinar produtos'}
  }
 }
 if(!['oca','aurora','mare','cinema'].includes(s.id))return null
 const chair=at(s,4,1.33)
 if(distanceTo(chair,avatar)<1.38&&clearLine(avatar,chair))return {kind:'sit',text:'Sentar'}
 return null
}
export function useSeat(){
 const w=walking
 if(w.seat>=0){w.seat=-1;w.vy=0;return}
 w.seat=w.room<0?100+benches.findIndex(p=>distanceTo(avatar,p)<1.48):w.room
 clearWalk()
 avatar.a=places[w.room]?.face===1?0:Math.PI
 w.yaw=avatar.a+Math.PI/2;w.pitch=.19
}
export const smooth=(t:number)=>clamp(t)**2*(3-2*clamp(t))
