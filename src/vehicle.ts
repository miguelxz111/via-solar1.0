import {winterSurface,winterGrip} from './winter.ts'
import {driveClearance} from './district.ts'
import {angle,clamp,slope,wet,clearance,route,rain,skyway,hasBridge,track} from './tracks.ts'
import {cars,thrust,ratios,output,tireFactor,type Setup} from './tuning.ts'
export {cars} from './tuning.ts'
export const rules={nitro:true}
// A carga aerodinâmica só começa a fazer efeito em velocidade, sem pesar nas manobras de estacionamento.
export const cornerGrip=(speed:number)=>1+1.5*clamp((speed-16)/33)
export const braking=1.49
export function roadGrip(x:number,z:number,rally:boolean,winter?:ReturnType<typeof winterSurface>){
 if(track.id===3)return winterGrip(x,z,rally,winter)*(1-.09*rain())
 return wet(x,z)?(rally?.91:.8)-.08*rain():1
}
export function driveLimit(id:number,grip:number,s?:Setup){
 const drive=s?.spec.drive??cars[id].drive
 const bias=track.id===3?(drive==='AWD'?1.12:drive==='FWD'?.96:.92):1
 return (s?.traction??thrust[id])*bias*grip
}
export const throttleGain=1.18
export const assist={abs:true,traction:true,stability:.73,sensitivity:1,manual:false}
export function vehicle(id=0,d=12,lane=0){
 return {...route(d,lane),id,setup:undefined as Setup|undefined,v:0,lat:0,yaw:0,steer:0,spin:0,slip:0,roll:0,pitch:0,ax:0,impact:0,hit:0,
  frontSkid:0,rearSkid:0,rearSpin:0,wallHit:0,hitX:0,hitZ:0,
  frontGrip:1,rearGrip:1,snow:0,ice:0,water:0,sliding:false,handLock:0,deck:false,lift:0,boost:1,boosting:false,launch:0,boostWait:0,spec:id,rpm:930,gear:1,shift:0,reverse:0,brake:0,gas:0,drift:0,draft:0,contact:0,rubbing:0,wallTime:0,lights:true,travel:0}
}
export type Car=ReturnType<typeof vehicle>
export const groundSpeed=(car:Car)=>Math.hypot(car.v,car.lat)
export const bodyWidths=[1,1.08,.93,1.07,.98,1.04]
export const wheelOffset=(id:number)=>.913*bodyWidths[id]
export type Input={recover?:boolean,analog?:boolean,steer:number,gas:number,brake:number,hand:boolean,boost?:boolean}
function impact(car:Car,closingSpeed:number){
 const strength=clamp(closingSpeed/13)
 if(closingSpeed>2.4&&(!car.contact||strength>car.impact+.3&&strength>.65)){
  car.impact=strength
  car.hit++
 }
 car.contact=.18
}
const limits=[32,32,20,11,6.2,3.6,1.9]
export function lock(v:number){
 const k=Math.abs(v)*3.6,points=[0,30,60,100,150,200,320]
 let i=1
 while(k>points[i]&&i<6)i++
 return (limits[i-1]+(limits[i]-limits[i-1])*clamp((k-points[i-1])/(points[i]-points[i-1])))*Math.PI/180
}
export function shift(c:Car,delta:number){
 if(!c.shift&&c.spec!==5){c.gear=clamp(c.gear+delta,1,8);c.shift=c.setup?.shift??.064}
}
// Amostra o piso em cada roda. Guarda a aderência em números no estado do carro
// para que o replay tenha uma cópia independente dos valores.
function contactPatches(c:Car){
 const car=cars[c.spec],rally=c.spec===4,winter=track.id===3
 const sn=Math.sin(c.a),cs=Math.cos(c.a),rainfall=rain()
 let front=0,rear=0,ice=0,snow=0,water=0
 for(let i=0;i<4;i++){
  const offset=(i<2?1:-1)*car.base*.5,side=i%2?.88:-.88
  const x=c.x+sn*offset+cs*side,z=c.z-cs*offset+sn*side
  const w=winter?winterSurface(x,z):undefined
  const surface=roadGrip(x,z,rally,w)
  const grip=c.setup?surface*tireFactor(c.setup.t.tire,surface<1,w?.ice??0,w?.snow??0):surface
  if(w){
   ice+=w.ice;snow+=w.snow
   water+=rainfall*w.asphalt
  }else if(surface<1)water++
  if(i<2)front+=grip;else rear+=grip
 }
 c.frontGrip=front*.5;c.rearGrip=rear*.5
 c.snow=snow*.25;c.ice=ice*.25;c.water=water*.25
}
// A embreagem virtual segura o giro na arrancada até o carro ganhar velocidade.
export function wheelForce(s:Setup,rev:number,speed:number){
 const r=Math.max(rev,s.id===5?.12:.32)
 const clutch=rev>0?speed*r/rev:s.id===5?s.gears[0]*r:s.gears[1]*r
 return s.spec.hp*735.5*output(s,r)*1.2/s.spec.m/Math.max(1,clutch)
}
function power(c:Car,input:Input,dt:number,human:boolean,bench=false){
 const s=c.setup,t=s?.t,car=s?.spec??cars[c.spec],top=car.top/3.6,speed=Math.abs(c.v),ev=c.spec===5
 c.boostWait=Math.max(0,c.boostWait-dt)
 c.boosting=!!(rules.nitro&&input.boost&&c.boost>0&&!c.boostWait&&input.gas>.6&&c.v>6&&!input.hand&&!input.brake&&c.wallTime<.55)
 if(c.boosting){
  c.boost=Math.max(0,c.boost-dt/(s?.seconds??4.5))
  if(!c.boost)c.boostWait=2
 }else if(c.v>11&&!c.impact&&!c.contact){
  c.boost=Math.min(1,c.boost+dt*(c.drift*.079+c.draft*.047+(c.v>32&&Math.abs(c.slip)<.13?.012:0)))
 }
 c.launch=Math.max(0,c.launch-dt)
 c.shift=Math.max(0,c.shift-dt)
 const rev=s?speed/s.gears[ev?0:c.gear]:ev?speed/top:speed/(top*ratios[c.gear])
 if(!ev&&(bench||!human||!assist.manual)){
  if(rev>.965&&c.gear<8)shift(c,1)
  else if(rev<.48&&c.gear>1)shift(c,-1)
 }
 c.gas=input.gas
 c.rpm+=((ev?rev*(s?.rpm??15500):Math.max(930+input.gas*460,clamp(rev)*(s?.rpm??7600)))-c.rpm)*dt*13
 c.brake=Math.max(input.brake,input.hand?.85:0)
 const damp=(amount:number)=>Math.sign(c.v)*Math.max(0,speed-amount*dt)
 if(bench)c.frontGrip=c.rearGrip=tireFactor(t?.tire??0,false,0,0)
 else contactPatches(c)
 const grip=(c.frontGrip+c.rearGrip)*.5
 const driven=s?c.frontGrip*s.front+c.rearGrip*(1-s.front):car.drive==='RWD'?c.rearGrip:car.drive==='FWD'?c.frontGrip:grip
 const corner=clamp(Math.abs(c.lat)*.14+Math.abs(c.yaw*c.v)/16)
 if(!input.brake||c.v>0||input.hand)c.reverse=0
 let v=c.v
 if(input.hand)v=damp(6*grip*(t?t.hand/100:1))
 else if(input.brake&&c.v>0)v=damp(braking*car.brakes*input.brake*grip*(1-.17*corner*corner)*(human&&!bench&&!assist.abs?.87:1))
 else if(input.brake&&(human||input.recover)){
  if((c.reverse+=dt)>.32)v=Math.max(-9,v-dt*4.8*input.brake*grip)
 }else if(input.gas&&c.v<0)v=damp(18*grip)
 else if(input.gas){
  const torque=ev?1:1.08+.23*Math.sin(Math.PI*clamp(rev*.89))
  const force=s?.engine?wheelForce(s,rev,speed):car.hp*735*torque/car.m/Math.max(12,speed)
  const traction=(bench?(s?.traction??thrust[c.spec])*driven:driveLimit(c.spec,driven,s))*(1-.14*corner*corner)*(c.launch>0?1.055:1)
  const effort=s?s.effort[ev?0:c.gear]:1
  const accel=Math.min(force,traction*effort)*(c.shift?.32:rev>1.04&&!c.boosting?0:throttleGain)
  const drag=(.108+1.06*(speed/top)**2*(s?.drag??1))*(1-.45*c.draft)
  v+=(accel*(t?input.gas**(100/t.pedal):input.gas)+(c.boosting?(s?.boost??7.8)*(!bench&&track.id===3?grip:1):0)-drag-(c.boosting?0:Math.max(0,v-top)*.87))*dt
 }else v=damp(.48+.00052*speed**2+.14*c.gear)
 if(!bench&&Math.abs(v)>.3)v-=9.81*slope(c.x,c.z,c.a)*dt
 v=clamp(v,-9,top*(c.boosting?(s?.limit??1.13):Math.max(1+c.draft*.025,(speed-.75*dt)/top)))
 c.ax+=((v-c.v)/dt-c.ax)*dt*10;c.v=v
 return grip*car.grip
}
// O teste de aceleração reaproveita a física longitudinal numa reta plana e seca.
export function bench(id:number,setup?:Setup){
 const c=vehicle(id),dt=1/120,pedals={gas:1,brake:0,hand:false,steer:0,boost:false}
 c.setup=setup?.signature?setup:undefined
 let hundred=0,two=0,start=0,passing=0
 for(let i=1;i<=120*65;i++){
  power(c,pedals,dt,true,true)
  const speed=c.v*3.6
  if(!start&&speed>=80)start=i
  if(!hundred&&speed>=100)hundred=i*dt
  if(!passing&&speed>=160)passing=(i-start)*dt
  if(!two&&speed>=200)two=i*dt
  if(speed>=(setup?.spec??cars[id]).top-.001)break
 }
 const top=c.v*3.6
 pedals.boost=true
 let peak=top
 for(let i=0;i<120*10&&c.boost>0&&rules.nitro;i++){
  power(c,pedals,dt,true,true);peak=Math.max(peak,c.v*3.6)
 }
 function stop(kmh:number){
  let distance=0
  c.v=kmh/3.6;pedals.gas=0;pedals.brake=1;pedals.boost=false
  for(let i=0;i<120*30&&c.v>0;i++){power(c,pedals,dt,true,true);distance+=c.v*dt}
  return distance
 }
 return {hundred,two,passing,top,peak,stop100:stop(100),stop200:stop(200)}
}
// Cada eixo tem um limite de força lateral conforme a carga nos pneus.
// Em manobras lentas, a direção passa aos poucos para o modelo geométrico, pois o ângulo de deriva fica instável.
export function integrate(c:Car,input:Input,dt:number,human=false){
 const s=c.setup,t=s?.t,car=s?.spec??cars[c.spec],grip=power(c,input,dt,human),v=Math.abs(c.v),L=car.base
 const aero=1+(cornerGrip(v)-1)*(1-c.handLock)*(1+(s?.aero??0))
 const mu=grip*aero
 const target=clamp(input.steer,-1,1)*lock(c.v)*(t?1+(t.steer-100)/100*(1-.7*clamp(v/50)):1)
 const counter=target*c.steer<0
 const rate=human
  ?(counter?21:!input.steer?15.5:input.analog?13:10.5-4*clamp(v/45))*assist.sensitivity
  :(!input.steer||counter?14:8.2)
 c.handLock+=((input.hand?1:0)-c.handLock)*(1-Math.exp(-dt*(input.hand?29*(t?t.hand/100:1):7.5)))
 c.steer+=(target-c.steer)*(1-Math.exp(-dt*rate))
 // A carga aerodinâmica reduz a transferência de peso para a frente nas freadas fortes.
 const b=L*car.front,a=L-b,load=clamp(car.front-c.ax*car.cg/(L*9.81*aero),.28,.76)
 const lateral=clamp((v-3)/5)
 const frontSlip=c.steer*Math.sign(c.v)-Math.atan2(c.lat+a*c.yaw,Math.max(v,3))
 const rearSlip=-Math.atan2(c.lat-b*c.yaw,Math.max(v,3))
 const slipPower=s&&human&&!assist.traction?clamp((car.hp/cars[c.spec].hp-1)*.25):0
 const spin=c.gas*((human&&!assist.traction?clamp(1-v/20)*(.37+slipPower):0)+(track.id===3?.23*Math.max(0,1-grip/car.grip):0))
 const skid=human&&!assist.abs?c.brake*.48:0
 // A patinagem da arrancada com o controle de tração desligado só entra nos efeitos visuais.
 const launch=human&&!assist.traction&&c.v>=0&&!c.brake?spin*clamp((c.gas-.65)/.35)*2:0
 const motion=clamp((v-1.5)/6),scrub=clamp((v-5)/5)
 const lockup=skid*clamp((c.brake-.75)*4)
 c.frontSkid=motion*Math.max(scrub*clamp((Math.abs(frontSlip)-.095)*4.8),lockup,car.drive==='RWD'?0:launch)
 c.rearSkid=motion*Math.max(scrub*clamp((Math.abs(rearSlip)-.095)*4.8),lockup,c.handLock*.8,car.drive==='FWD'?0:launch)
 // Frear ou acelerar gasta parte da aderência disponível para virar.
 const drive=clamp(c.ax/Math.max(3,(s?.traction??thrust[c.spec])*(c.rearGrip+c.frontGrip)*.5))
 const stop=clamp(-c.ax/(braking*car.brakes))
 const bias=t?(t.bias-60)/100:0
 const frontBudget=Math.sqrt(1-(.36+bias)*stop**2-(s?.spec.drive==='AWD'?.09+.28*(s.front-.5):car.drive==='FWD'?.45:.09)*drive**2)
 const rearBudget=Math.sqrt(1-(.25-bias)*stop**2-(s?.spec.drive==='AWD'?.1-.28*(s.front-.5):car.drive==='RWD'?.47:.1)*drive**2)
 const balance=s?s.aero*(s.t.balance-50)/65:0
 const stiffness=t?1+(t.spring-100)*.001-(t.camber*.018)-t.toe*.012:1
 const rearScale=s?1-balance-(t?.tire===3?.21:0)-s.diff*drive*.083+s.coast*stop*.05:1
 const front=9.81*aero*c.frontGrip*car.grip*frontBudget*load*(1-skid-(car.drive==='FWD'?spin:0))*Math.tanh(frontSlip*10.8*stiffness)*(1+balance)
 const rear=9.81*aero*c.rearGrip*car.grip*rearBudget*(1-load)*(1.08-.91*c.handLock-(car.drive==='RWD'?spin*(1-c.handLock):0))*Math.tanh(rearSlip*13.5*stiffness)*rearScale
 const stable=human?assist.stability:.73
 const yawTarget=c.v*Math.tan(c.steer)/L
 const inertia=car.m*L*L*.23
 const torque=car.m*(front*a-rear*b)
 const assistYaw=(clamp(yawTarget,-10*mu/Math.max(v,1),10*mu/Math.max(v,1))-c.yaw)*stable*(3.2-3.08*c.handLock)
 c.yaw+=dt*((torque/inertia+assistYaw)*lateral+(yawTarget-c.yaw)*18*(1-lateral))
 c.yaw=clamp(c.yaw,-1.65,1.65)
 const damping=(.4+(1.2+stable*4.7)*(1-c.handLock))*(t?1+(t.damper-100)*.003+t.toe*.02:1)
 c.lat+=dt*((front+rear-c.yaw*c.v)*lateral+(b*yawTarget-c.lat)*20*(1-lateral)-damping*c.lat*clamp(Math.abs(c.lat)/4))
 c.lat=clamp(c.lat,-v*.84,v*.84)
 if(v<.04)c.lat=c.yaw=0
 c.a=angle(c.a+c.yaw*dt)
 c.slip=-Math.atan2(c.lat,Math.max(v,2))
 const slide=Math.abs(c.slip)
 c.sliding=v>4&&(slide>(c.sliding?.075:.16)||c.handLock>.35)
 const drift=clamp(slide*2+c.handLock*.42)*clamp((v-3)/6)
 c.drift+=(drift-c.drift)*dt*(c.sliding?14:8)
 c.roll+=(-clamp(c.yaw*c.v,-13,13)*car.cg*.009*(t?100/t.bar:1)-c.roll)*dt*7*(t?t.damper/100:1)
 c.pitch+=(c.ax*car.cg*.007*(t?100/t.spring:1)-c.pitch)*dt*7*(t?t.damper/100:1)
 c.v*=1-dt*Math.min(.41,Math.abs(c.lat)*.011)
 const rotation=c.v*dt/(s?.radius??.36)*(1-lockup*1.85)
 c.spin-=rotation*(1+(car.drive==='RWD'?0:launch))
 c.rearSpin-=rotation*(1-c.handLock)*(1+(car.drive==='FWD'?0:launch))
 c.travel+=groundSpeed(c)*dt
 c.impact=Math.max(0,c.impact-dt*3.6);c.contact=Math.max(0,c.contact-dt)
 const previousX=c.x,previousZ=c.z
 const sin=Math.sin(c.a),cos=Math.cos(c.a)
 c.x+=(sin*c.v+cos*c.lat)*dt;c.z+=(-cos*c.v+sin*c.lat)*dt
 if(!track.orla&&hasBridge()&&Math.abs(c.z+750)<11&&Math.abs(c.x)>166&&Math.abs(c.x)<190)c.deck=true
 if(Math.abs(c.x)>189||Math.abs(c.z+750)>12)c.deck=false
 c.lift=c.deck?skyway(c.x):0
 const exploring=human&&track.orla&&!track.farol
 const space=exploring?driveClearance:(x:number,z:number)=>clearance(x,z,c.deck)
 c.rubbing=Math.max(0,c.rubbing-dt)
 // Testa a cápsula do carro contra os limites da via. De raspão, parte da velocidade segue pela parede.
 for(const end of exploring?[-1,0,1]:[-1,1]){
  const arm=end*L*.47
  let x=c.x+sin*arm,z=c.z-cos*arm
  let dist=space(x,z)
  // Em alta velocidade, testa também o meio do deslocamento para pegar divisórias finas.
  if(v>74&&dist<2.3){
   const mx=x+(previousX-c.x)*.5,mz=z+(previousZ-c.z)*.5
   const mid=space(mx,mz)
   if(mid<1.04&&mid<dist){
    c.x=(previousX+c.x)*.5;c.z=(previousZ+c.z)*.5
    x=mx;z=mz;dist=mid
   }
  }
  if(dist>=1.04)continue
  const dx=space(x+.08,z)-space(x-.08,z),dz=space(x,z+.08)-space(x,z-.08)
  const len=Math.hypot(dx,dz)
  if(!Number.isFinite(len)||len<1e-6){c.x=previousX;c.z=previousZ;continue}
  const nx=dx/len,nz=dz/len
  c.x+=nx*(1.05-dist);c.z+=nz*(1.05-dist)
  const along=sin*nx-cos*nz,side=cos*nx+sin*nz
  const vn=c.v*along+c.lat*side
  if(vn<0){
   // Tira a velocidade na direção do muro. As batidas mais fortes ainda dão um pequeno rebote.
   const impulse=-vn*(1+clamp((-vn-7)/100,0,.09))
   const friction=Math.max(0,-vn-4)*.42+Math.max(0,-vn-12)*.94
   const retain=.99-clamp(friction/Math.max(1,v),0,.32)
   c.v=(c.v+impulse*along)*retain;c.lat=(c.lat+impulse*side)*retain
   c.yaw=clamp(c.yaw+clamp(-vn*side*arm*.052,-.42,.42),-1.65,1.65)
   const hits=c.hit
   impact(c,-vn)
   if(c.hit!==hits){
    c.wallHit=c.hit
    c.hitX=x-nx*dist;c.hitZ=z-nz*dist
   }
   c.rubbing=.1
   // Uma batida forte já conta como contato com o muro. Uma raspada leve tem tolerância.
   c.wallTime=Math.max(c.wallTime,.47*clamp((-vn-7)/10))
  }
 }
 // O tempo de contato cai aos poucos entre batidas. Uma raspada perde pouca velocidade,
 // mas insistir contra o muro aplica arrasto a cada passo da física.
 c.wallTime=c.rubbing?Math.min(1,c.wallTime+dt):Math.max(0,c.wallTime-3*dt)
 if(c.rubbing&&c.wallTime>.16){
  const drag=1-dt*1.3*clamp((c.wallTime-.16)/.45)*clamp((v-9)/22)
  c.v*=drag;c.lat*=drag
 }
}
export function collide(a:Car,b:Car){
 if(Math.abs(a.lift-b.lift)>3||Math.abs(a.x-b.x)>6||Math.abs(a.z-b.z)>6)return
 let min=4.12,dx=0,dz=0,armA=0,armB=0
 const sa=Math.sin(a.a),ca=Math.cos(a.a),sb=Math.sin(b.a),cb=Math.cos(b.a)
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const u=i*cars[a.id].base*.46,v=j*cars[b.id].base*.46
  const x=a.x-b.x+u*sa-v*sb,z=a.z-b.z-u*ca+v*cb,d=x*x+z*z
  if(d<min){min=d;dx=x;dz=z;armA=u;armB=v}
 }
 if(min>=4.12)return
 const distance=Math.sqrt(min)
 const relX=a.v*sa+a.lat*ca-b.v*sb-b.lat*cb
 const relZ=-a.v*ca+a.lat*sa+b.v*cb-b.lat*sb
 if(distance<1e-5||dx*(a.x-b.x)+dz*(a.z-b.z)<0){
  dx=a.x-b.x;dz=a.z-b.z
  // Se os centros coincidirem, usa a direção do carro para separar os dois.
  if(Math.hypot(dx,dz)<1e-5){dx=ca;dz=sa;armA=armB=0}
 }
 const length=Math.hypot(dx,dz),nx=dx/length,nz=dz/length
 const massA=a.setup?.spec.m??cars[a.spec].m,massB=b.setup?.spec.m??cars[b.spec].m
 const ratio=massB/(massA+massB)
 const penetration=Math.max(0,2.04-distance-.015)*.72
 const closingSpeed=Math.max(0,-relX*nx-relZ*nz)
 const impulse=closingSpeed*(closingSpeed>7?1.08:1)
 const push=(c:Car,s:number,cos:number,f:number,arm:number,imp:number)=>{
  const lateral=nx*cos+nz*s
  c.x+=nx*penetration*f;c.z+=nz*penetration*f
  c.v+=imp*f*(nx*s-nz*cos);c.lat+=imp*f*lateral
  c.yaw=clamp(c.yaw+clamp(imp*arm*f*lateral*.048,-.38,.38),-1.65,1.65)
  if(closingSpeed)impact(c,closingSpeed*Math.abs(f)*1.45)
 }
 push(a,sa,ca,ratio,armA,impulse);push(b,sb,cb,ratio-1,armB,impulse)
}
