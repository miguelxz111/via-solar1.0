import {angle,clamp,lap,slope,track,wrap,type Point} from './tracks.ts'
import {tireFactor,type Setup} from './tuning.ts'
import {winterSurface} from './winter.ts'
import {braking,cars,cornerGrip,driveLimit,roadGrip,throttleGain} from './vehicle.ts'

type Course=(distance:number,lane?:number)=>Point

// Cada traçado e sentido tem sua linha de corrida. A entrada e a saída
// de cada curva são suavizadas para ligar os ápices nas chicanes.
export function racingLine(course:Course){
 const lane=new Float32Array(lap)
 if(track.farol)return lane
 const edge=Math.min(3,track.width*.32)
 for(let i=0;i<lap;){
  const k=course(i).k
  if(!k){i++;continue}
  let end=i+1
  while(end<lap&&course(end).k===k)end++
  const centre=(i+end)/2,radius=(end-i)/2+65
  for(let j=i-100;j<=end+100;j++){
   const t=Math.abs(j-centre)/radius
   const offset=t<1?Math.cos(t*Math.PI):-clamp(1-(t-1)*radius/35)
   lane[wrap(j)]+=Math.sign(k)*edge*offset
  }
  i=end
 }
 // Suaviza a soma dos desvios ao longo da volta, inclusive na linha de chegada.
 const out=new Float32Array(lap)
 let sum=0
 for(let i=-32;i<=32;i++)sum+=lane[wrap(i)]
 for(let i=0;i<lap;i++){
  out[i]=clamp(sum/65,-edge,edge)
  sum+=lane[wrap(i+33)]-lane[wrap(i-32)]
 }
 return out
}

export function speedPlan(course:Course,line:Float32Array,id:number,s?:Setup){
 const car=s?.spec??cars[id],limit=new Float32Array(lap),decel=new Float32Array(lap)
 const traction=new Float32Array(lap),boost=new Float32Array(lap)
 const rally=id===4
 function compound(x:number,z:number){
  if(!s?.t.tire)return roadGrip(x,z,rally)
  const w=track.id===3?winterSurface(x,z):undefined
  const base=roadGrip(x,z,rally,w)
  return base*tireFactor(s.t.tire,base<1,w?.ice??0,w?.snow??0)
 }
 // Reserva aderência para esterçar mesmo nos carros com freios muito fortes.
 const reserve=s?Math.min(.94,14*.94/Math.sqrt(cars[id].brakes*car.brakes)):.94
 const sample=(d:number)=>course(d,line[wrap(d)])
 for(let i=0;i<lap;i++){
  const p=sample(i),a=sample(i-24),b=sample(i+24)
  const heading=Math.atan2(b.x-a.x,a.z-b.z)
  const turn=angle(Math.atan2(b.x-p.x,p.z-b.z)-Math.atan2(p.x-a.x,a.z-p.z))
  const curvature=Math.max(Math.abs(turn)/24,Math.abs(p.k)*.88)
  const along=car.base*.5,sn=Math.sin(heading),cs=Math.cos(heading)
  const front=compound(p.x+along*sn,p.z-along*cs)
  const rear=compound(p.x-along*sn,p.z+along*cs)
  const grip=Math.min(front,rear)*.65+Math.max(front,rear)*.35
  const grade=9.81*slope(p.x,p.z,heading)
  decel[i]=car.brakes*braking*reserve*grip+grade
  traction[i]=driveLimit(id,s?front*s.front+rear*(1-s.front):car.drive==='FWD'?front:car.drive==='RWD'?rear:grip,s)
  boost[i]=(s?.boost??7.8)*(track.id===3?grip:1)-grade
  // Como a aderência aumenta com a velocidade, estima o limite da curva em várias iterações.
  const base=9.81*car.grip*grip/Math.max(.0001,curvature)
  let speed=s?155:125
  for(let j=0;j<4;j++)speed=Math.sqrt(base*(s?1+(cornerGrip(speed)-1)*(1+s.aero):cornerGrip(speed)))
  const cornerReserve=s?Math.min(1,1.29/(car.grip*grip*(1+s.aero*.65))):1
  limit[i]=speed*speed*(s?.t.tire===3?.83:cornerReserve)
 }
 // Percorre a volta duas vezes para calcular a frenagem também nas curvas logo após a largada.
 let v2=Infinity
 for(let j=2*lap-1;j>=0;j--){
  const i=j%lap
  v2=Math.min(limit[i],v2+2*decel[i])
  limit[i]=v2
 }
 for(let i=0;i<lap;i++)limit[i]=Math.sqrt(limit[i])
 // Antes de usar nitro, simula os próximos metros para ver se ainda dá para frear.
 // A aceleração leva em conta a tração nas rodas motrizes e a potência disponível.
 function canBoost(index:number,speed:number,pace:number,remaining:number){
  const horizon=Math.min(remaining,Math.max(36,speed*.8))
  let v=speed
  for(let d=0;d<horizon;d+=6){
   const i=wrap(index+d)
   const accel=throttleGain*Math.min(traction[i],car.hp*735/car.m/v)+boost[i]
   v=Math.sqrt(v*v+12*accel)
   if(limit[i]*pace<v+1)return false
  }
  return true
 }
 return {limit,canBoost}
}
