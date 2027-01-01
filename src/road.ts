import {effective} from './tuning.ts'
import {foot,resetWalk,tickWalk} from './walk.ts'
import {populate,tickPeople,people,protectWalkers} from './pedestrians.ts'
import {racingLine,speedPlan} from './racing.ts'
import {route,nearest,track,setTrack,lap,clamp,angle,wrap,gap,path,avenue,cityLap,rain,insideLane} from './tracks.ts'
import {cars,vehicle,integrate,collide,lock,rules,groundSpeed,type Car,type Input} from './vehicle.ts'
import {orlaSpawn} from './orla.ts'
import {orlaDriver,updateOrlaTraffic,type OrlaDriver} from './orla-traffic.ts'
export * from './tracks.ts'
export * from './vehicle.ts'

export const config={mode:0,laps:2,rivals:5,skill:1,traffic:1,open:false,reverse:false,seed:1,car:0,equal:true,nitro:true}
export const modes=['Exploração livre','Corrida rápida','Circuito','Ponto a ponto','Contra o relógio','Drift','Campeonato']
export const traits=['Agressivo','Cauteloso','Técnico','Impulsivo','Equilibrado','Defensivo','Paciente']
const names=['Iara','Bento','Nina','Otávio','Lia','Tom','Luna','Noah','Rafa','Sol','Davi','Liz','Theo','Alex','Eva']
export const colors=[0x23b4d9,0xffad1f,0x55cd76,0x8148ea,0xff5840,0xe2e8f4,0xdb3671,0x4487ff,0xf8e35a,0x238a78,0xaaa5ad,0x2299fe,0xf79141,0xca6aff,0x16ab81]
export const state=vehicle()
state.v=9
export const keys=new Set<string>()
export const analog={steer:0,gas:0,brake:0,hand:false,boost:false}
export const race={active:false,done:false,index:0,time:0,count:0,laps:1,length:0,lapTime:0,best:0,last:0,position:1,peak:0,fastest:0,fastName:"",score:0,combo:1,total:0,record:0}
export const gates:ReturnType<typeof route>[]=[]
export type Sample=[number,number,number,number]
export let ghost:Sample[]=[],bestRun:Sample[]=[],run:Sample[]=[]
export let distance=12,clock=0
export const sectors={times:[] as number[],start:0,index:0}
let ghostGates:number[]=[]
export const ghostTime=()=>race.time-(track.farol?0:race.lapTime)
export function loadGhost(data:Sample[],times:number[]=[]){
 ghost.push(...data);ghostGates=times
}
export function ghostDelta(){
 if(!ghost.length)return 0
 const elapsed=ghostTime()
 // Compara o fantasma no trecho entre os portões atuais. A prova passa duas vezes pela mesma rua.
 const first=track.farol?Math.floor((ghostGates[player.gate-1]||0)/.075):0
 const end=track.farol?Math.min(ghost.length,Math.ceil((ghostGates[player.gate]||Infinity)/.075)+1):ghost.length
 let min=Infinity,best=elapsed
 for(let i=first;i<end;i++){
  const [t,x,z]=ghost[i]
  const d=(x-state.x)**2+(z-state.z)**2
  if(d<min){min=d;best=t}
 }
 return elapsed-best
}
let random=()=>0,dir=1,start=12,signChange=0
export const direction=()=>dir
export const course=(d:number,lane=0)=>{
 const p=route(start+dir*d,dir*lane)
 if(dir<0){p.a=angle(p.a+Math.PI);p.k*=-1}
 return p
}
const profiles=new Map<number,ReturnType<typeof speedPlan>>()
let line:Float32Array
function envelope(c:Car){
 const key=c.spec+(c.setup?cars.length:0)
 if(!profiles.has(key))profiles.set(key,speedPlan(course,line,c.spec,c.setup))
 return profiles.get(key)!
}
export function brakeCue(){
 if(!race.active||state.v<18||race.total-player.progress<22)return ''
 const table=envelope(state).limit,d=Math.floor(player.d)
 const soon=table[wrap(d+Math.round(state.v*.5))]
 if(state.v<soon*.986)return ''
 for(let i=0;i<Math.min(race.total-player.progress,810);i+=8){
  const turn=path[wrap(start+dir*(d+i))].k*dir
  if(Math.abs(turn)>.0001)return (turn>0?'Freie  ↱':'↰  Freie')+'  '+Math.round(table[wrap(d+i)]*3.6)+' km/h'
 }
 return ''
}
function driver(i:number,traffic=false){
 const trait=(config.seed+i+7)%7,skill=config.skill
 const pace=[.55,.69,.865,1.041][skill]+random()*[.10,.095,.075,.034][skill]
 const risk=[.93,.15,.57,1,.53,.62,.25][trait]
 const reaction=[.42,.29,.17,.07][skill]+random()*[.4,.24,.15,.085][skill]
 const row=i<0?0:Math.floor((i+1)/2)
 const d=row===0?0:row%2?Math.ceil(row/2)*6.25:-row/2*10.8
 const lane=(i%2===0?1:-1)*(row>0&&!(row%2)?4.65:2.05)
 const rolled=Math.floor(random()*6)
 const id=i<0?config.car:traffic?i%6:config.mode===6?(config.seed+i*5)%6:rolled
 const car=Object.assign(vehicle(id),course(d,lane))
 if(!traffic&&config.equal)car.spec=config.car
 if(!traffic&&(i<0||config.equal))car.setup=effective(config.car)
 if(!traffic)car.launch=1.15
 return {car,name:i<0?'Você':names[i%names.length],color:colors[i%colors.length],trait,traffic,pace,risk,reaction,
  lapStart:0,best:0,times:[] as number[],d,lane,goal:lane,side:lane,progress:d,gate:0,finish:0,errors:0,passes:0,stuck:0,
  previous:{x:car.x,z:car.z,lift:car.lift},abandoned:false,missedGate:false,lastGateTime:0,recoveries:0,
  wait:reaction,think:0,decision:0,error:0,late:0,off:0,pressure:0,paceFactor:1,passing:-1,passLane:0,passTime:0,passStops:0,alongside:false,following:false,
  control:{steer:0,gas:0,brake:0,hand:false,boost:false,recover:false},idle:0,stops:0}
}
export type Pilot=ReturnType<typeof driver>
export const bots:Pilot[]=[],traffic:Pilot[]=[]
const orlaTraffic:OrlaDriver[]=[]
export const player=driver(-1)
player.car=state
export const standings:Pilot[]=[]
const all:Pilot[]=[]
export function lightAt(s:number){
 const phase=clock%14
 if(track.id>1)return false
 const stops=track.id===0?[84,194,674,994]:[lap*.21,lap*.66]
 return stops.some((pos,i)=>{const ahead=gap(pos-s)*dir;return ahead>=-1&&ahead<18&&(i%2?phase<5:phase>8)})
}
export const redLight=(d:number)=>lightAt(wrap(start+dir*d))
export function spawnTraffic(live=true){
 traffic.length=0
 orlaTraffic.length=0
 if(track.orla){
  for(let i=0;i<(track.farol?0:8);i++){
   const p=driver(i,true)
   traffic.push(p);orlaTraffic.push(orlaDriver(p.car,i))
  }
  all.splice(0,all.length,player,...traffic)
  return
 }
 const amount=live?[0,4,8,14][config.traffic]:0
 for(let i=0;i<amount;i++){
  const p=driver(i,true)
  p.d=lap*(i+.43)/amount
  if(gap(p.d)>-30&&gap(p.d)<30)p.d=gap(p.d)<0?lap-34:34
  p.lane=p.goal=track.width*.65
  p.wait=0;p.car.v=8
  Object.assign(p.car,course(p.d,p.lane))
  traffic.push(p)
 }
 all.splice(0,all.length,player,...bots,...traffic)
}
export function free(){
 resetWalk();populate(-1)
 state.setup=effective(state.id)
 profiles.clear();rules.nitro=config.nitro;player.finish=0;race.active=race.done=false;race.count=0;bots.length=standings.length=0
 dir=1;start=12;spawnTraffic()
}
export function lobby(){
 distance=12;keys.clear()
 Object.assign(state,vehicle(config.car),{v:9})
 free()
}
export function mapChange(id:number,weather?:number,time?:number,variant=0){
 setTrack(id,weather,time,variant);lobby()
}
export function enterOrla(){
 setTrack(0,0,2)
 track.orla=true
 keys.clear()
 Object.assign(state,vehicle(config.car),orlaSpawn)
 race.time=race.index=0
 gates.length=0;ghost=[];run=[];bestRun=[]
 free()
}
export function farolTrial(){
 setTrack(0,0,2,0,true)
 Object.assign(config,{mode:4,laps:2,reverse:false,rivals:0,open:false,nitro:false,seed:1})
 begin()
}
export function begin(){
 resetWalk();populate(-1)
 let n=config.seed+199*track.id
 random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 dir=config.reverse?-1:1
 start=track.id===0?48:55
 profiles.clear();rules.nitro=config.nitro
 const length=config.mode===3?lap*.76:lap
 const laps=config.mode===3?1:config.laps
 Object.assign(race,{active:true,done:false,index:0,time:0,count:4.8,laps,length,lapTime:0,best:0,last:0,position:1,peak:0,fastest:0,fastName:"",score:0,combo:1,total:length*laps,record:0})
 gates.length=0
 const count=track.farol?18:Math.ceil(length/105)
 for(let i=1;i<=count;i++)gates.push(course(length*i/count))
 const hero=driver(-1)
 if(config.mode===4||config.mode===5||!config.rivals)Object.assign(hero.car,course(0))
 Object.assign(state,hero.car);Object.assign(player,hero,{car:state})
 bots.length=0
 if(config.mode!==4&&config.mode!==5)for(let i=0;i<config.rivals;i++)bots.push(driver(i))
 // No Especialista, a opção Original pode pôr um rival no carro do jogador se todos forem mais lentos.
 if(config.skill===3&&!config.equal&&config.mode!==6&&bots.length&&
    bots.every(o=>cars[o.car.id].top<cars[config.car].top)){
  bots[0].car.id=bots[0].car.spec=config.car
 }
 spawnTraffic(config.open)
 standings.splice(0,standings.length,player,...bots)
 line=racingLine(course)
 for(const p of standings)envelope(p.car)
 standings.sort((a,b)=>b.d-a.d);race.position=standings.indexOf(player)+1
 run=[];bestRun=[];ghost=[];ghostGates=[];signChange=0;keys.clear()
 sectors.times.length=0;sectors.start=sectors.index=0
}
function respawn(p:Pilot){
 p.stops++
 const prev=p.gate*race.length/gates.length
 const d=prev+.05
 const c=p.car
 let lane=0
 for(const l of [0,-3.4,3.4,-5.8,5.8]){
  const pos=course(d,l)
  if(Math.abs(l)>track.width-1.6)continue
  if(!all.some(o=>o!==p&&Math.hypot(o.car.x-pos.x,o.car.z-pos.z)<5)){lane=l;break}
 }
 Object.assign(c,vehicle(c.id),course(d,lane),{lights:c.lights,setup:c.setup,spec:c.spec,boost:c.boost})
 p.d=p.progress=d;p.lane=p.goal=lane;p.stuck=0;p.think=0;p.passing=-1;p.following=false
 p.previous={x:c.x,z:c.z,lift:c.lift}
 p.missedGate=false;p.lastGateTime=race.time;p.recoveries++
}
export function reset(){
 keys.clear()
 if(race.active){respawn(player);race.combo=1;return}
 if(track.orla){
  Object.assign(state,vehicle(config.car),orlaSpawn,{lights:state.lights,boost:state.boost,setup:effective(config.car)})
  return
 }
 const d=nearest(state.x,state.z)
 for(const s of [0,-7,7,-14,14,-21,21]){
  const point=vehicle(config.car,d+s)
  if(traffic.some(o=>Math.hypot(o.car.x-point.x,o.car.z-point.z)<5))continue
  Object.assign(state,point,{lights:state.lights,boost:state.boost,setup:effective(config.car)});break
 }
}
function locate(p:Pilot){
 const c=p.car,s=nearest(c.x,c.z),point=route(s)
 p.d=wrap(dir*(s-start))
 p.side=((c.x-point.x)*Math.cos(point.a)+(c.z-point.z)*Math.sin(point.a))*dir
}
function judge(p:Pilot,dt=0){
 if(p.finish||p.abandoned)return
 const step=race.length/gates.length
 const goal=(p.gate+1)*step
 const offset=gap(p.d-goal),current=goal+offset
 p.progress=clamp(current,p.gate*step-45,goal-.01)
 const g=gates[p.gate%gates.length],c=p.car
 const sin=Math.sin(g.a),cos=Math.cos(g.a)
 const dx=c.x-p.previous.x,dz=c.z-p.previous.z
 const previousAlong=(p.previous.x-g.x)*sin-(p.previous.z-g.z)*cos
 const along=(c.x-g.x)*sin-(c.z-g.z)*cos
 const previousLift=p.previous.lift
 p.previous.x=c.x;p.previous.z=c.z;p.previous.lift=c.lift
 if(offset>20&&offset<step*2)p.missedGate=true
 // Cruza o segmento percorrido com o plano do próximo portão, contando também a faixa extra.
 // Saltos grandes de posição são ignorados para que um reset não valide um portão.
 if(Math.abs(offset)>32||previousAlong>=0||along<0||dx*dx+dz*dz>36)return
 const t=along/(along-previousAlong)
 if(c.lift+(previousLift-c.lift)*t>1)return
 const lane=((c.x-dx*t-g.x)*cos+(c.z-dz*t-g.z)*sin)*dir
 if(lane< -track.width-1||lane>track.width+insideLane(wrap(start+dir*goal))+1)return
 const crossedAt=race.time-t*dt
 p.gate++
 p.missedGate=false;p.lastGateTime=crossedAt;p.recoveries=0
 p.times.push(crossedAt)
 if(p===player){
  race.index=p.gate%gates.length
  const sector=Math.floor(3*p.gate/(gates.length*(track.farol?race.laps:1)))
  if(sector>sectors.index){
   sectors.times[(sector-1)%3]=crossedAt-sectors.start
   sectors.start=crossedAt;sectors.index=sector
  }
 }
 if(p.gate%gates.length)return
 const split=crossedAt-p.lapStart;p.lapStart=crossedAt
 if(!p.best||split<p.best)p.best=split
 if(!race.fastest||split<race.fastest){race.fastest=split;race.fastName=p.name}
 if(p===player){
  const t=crossedAt-race.lapTime;race.last=t;race.lapTime=crossedAt
  if(!race.best||t<race.best){race.best=t;bestRun=run}
  if(track.farol){if(p.gate===gates.length*race.laps)bestRun=run}
  else if(config.mode===4&&(!ghost.length||t<ghost[ghost.length-1][0]))ghost=run
  if(!track.farol)run=[]
 }
 if(p.gate>=gates.length*race.laps){p.finish=crossedAt;p.progress=race.total}
}
export function pass(){locate(player);if(race.active&&!race.count)judge(player)}
// Antes de guardar espaço para a ultrapassagem, considera quem vem mais rápido por trás.
function occupied(p:Pilot,target:Pilot,lane:number,ahead:number){
 const c=p.car
 return all.some(o=>{
  if(o===p||o===target||o.finish||o.abandoned||Math.abs(o.car.lift-c.lift)>3)return false
  const d=gap(o.d-p.d),next=d+(o.car.v-c.v)*.85
  return Math.min(d,next)<ahead+6&&Math.max(d,next)>-7&&Math.abs(o.side-lane)<2.65
 })
}
function passLine(p:Pilot,leader:Pilot|undefined,ahead:number,left:number,right:number,interval:number){
 const c=p.car,v=c.v,aim=p.goal
 if(p.trait===5&&p.pressure)p.goal=clamp(p.side,-2,2)
 if(p.passing>=0){
  const o=all[p.passing],d=gap(o.d-p.d)
  p.passTime+=interval
  if(o.abandoned||o.finish||o.stops!==p.passStops||d>60||p.passTime>6||o.missedGate||p.missedGate||Math.abs(o.car.lift-c.lift)>3)p.passing=-1
  else if(d< -5){
   if(p.alongside&&!o.traffic&&!c.contact&&p.progress>o.progress&&p.progress-o.progress<15&&race.time>p.idle){
    p.passes++;c.boost=clamp(c.boost+.11);p.idle=race.time+3
   }
   p.passing=-1
  }else if(d>5&&(Math.abs(o.side-p.passLane)<2.4||occupied(p,o,p.passLane,d))){
   p.passing=-1
   return
  }else{
   if(Math.abs(d)<3&&Math.abs(o.side-p.side)>1.9)p.alongside=true
   p.goal=p.passLane
  }
 }
 if(p.passing<0&&leader&&ahead<Math.max(21,v*.68)+p.risk*10&&leader.car.v<v+2){
  const side=leader.side>aim?-1:1
  for(const sign of [side,-side]){
   const lane=leader.side+sign*3.55
   if(Math.abs(lane)>track.width-1.8||sign<0&&left||sign>0&&right)continue
   if(occupied(p,leader,lane,ahead))continue
   p.goal=p.passLane=lane;p.passing=all.indexOf(leader)
   p.passStops=leader.stops;p.alongside=false;p.passTime=0
   break
  }
 }
}
// O piloto lê a pista adiante e aciona os pedais, o volante e o nitro pelos controles do carro.
function plan(p:Pilot,dt:number){
 const c=p.car
 if((p.wait-=dt)>0)return
 const v=Math.max(0,c.v)
 if((p.think-=dt)>0)return
 const interval=p.traffic?.12:.017+p.reaction*.063
 p.think=interval;p.decision-=interval;p.error-=interval
 let ahead=Infinity,leader:Pilot|undefined,left=0,right=0
 c.draft=0;p.pressure=0
 for(const o of all){
  if(o===p||o.finish||o.abandoned||Math.abs(o.car.lift-c.lift)>3)continue
  const d=gap(o.d-p.d),lane=o.side-p.side
  if(d< -15||d>75)continue
  if(d<0&&Math.abs(lane)<3)p.pressure=1
  if(d>4&&d<22&&Math.abs(lane)<1.5)c.draft=clamp((22-d)/14)
  if(d>0&&Math.abs(lane)<2.48&&d<ahead){ahead=d;leader=o}
  if(d<10&&d> -6){
   if(lane<0&&lane>-5.4)left=1
   if(lane>0&&lane<5.4)right=1
  }
 }
 if(p.decision<=0){
  p.decision=1.5+random()*3.4;p.paceFactor=.988+random()*.017
  const errorChance=[.27,.155,.076,.034][config.skill]*[1.15,.74,.46,1.55,.94,.8,1.62][p.trait]*(1+.33*p.pressure)
  if(!p.traffic&&random()<errorChance){
   p.errors++;p.error=.52+random()*1.2
   p.late=(random()<p.risk?.65:-1)*(.048+random()*.12)
   p.off=(random()-.5)*(5-config.skill)
  }
 }
 const look=clamp(5+v*(p.traffic?.47:.72),6,50)
 const index=Math.floor(p.d)
 const aim=p.traffic?track.width*.65:line[wrap(index+Math.round(look))]
 p.goal=aim
 if(!p.traffic)passLine(p,leader,ahead,left,right,interval)
 if(left&&p.goal<p.side||right&&p.goal>p.side)p.goal=p.side
 const change=interval*(p.traffic?4:p.passing>=0?6+2*p.risk:13)
 p.lane+=clamp(p.goal-p.lane,-change,change)
 const lane=clamp(p.lane+(p.error>0?p.off:0),-track.width+1.6,track.width-1.6)
 const target=course(p.d+look,lane)
 const diff=angle(Math.atan2(target.x-c.x,c.z-target.z)-c.a)
 const demand=Math.atan(2*cars[c.spec].base*Math.sin(diff)/look)
 const gain=p.traffic?.14:.14+.26*clamp((v-15)/26)
 p.control.steer=clamp((demand*1.08+gain*diff-.027*c.yaw)/(lock(v)*(c.setup?1+(c.setup.t.steer-100)/100*(1-.7*clamp(v/50)):1)),-1,1)
 const table=p.traffic?null:envelope(c),max=(c.setup?.spec??cars[c.spec]).top/3.6
 const margin=Math.ceil(1+v*(.04+.15*p.reaction))
 const limit=table?table.limit[wrap(index+margin)]:18
 const pace=p.pace*p.paceFactor*(1-rain()*(1-p.risk)*.025)*(p.error>0?1+p.late:1)
 const remaining=race.total-p.progress
 let goal=p.traffic?Math.min(limit*.85,8+p.pace*7+(p.trait%4)):limit*pace
 if(p.traffic&&redLight(p.d))goal=0
 if(Math.abs(diff)>.5)goal=Math.min(goal,8)
 p.following=false
 if(leader){
  const safe=5+v*(p.traffic?.68:.105-.055*p.risk)
  const creep=!p.traffic&&ahead>1.1&&v<4&&Math.abs(p.goal-leader.side)>2.7?2.8:0
  const follow=Math.max(creep,leader.car.v+(ahead-safe)*1.35)
  p.following=follow<goal
  goal=Math.min(goal,follow)
 }
 const boost=!!table&&config.nitro&&v>13&&goal>v+3&&(!leader||ahead>18)&&
  (c.boosting||c.boost>.22||remaining<260)&&table.canBoost(index,v,pace,remaining)
 p.control.boost=boost
 goal=Math.min(goal,max*(boost?(c.setup?.limit??1.13):1+.025*c.draft))
 p.control.recover=false
 p.control.gas=clamp((goal-v)*.94)*clamp(p.pace*1.24)
 p.control.brake=clamp((v-goal)*.71)
}
function driveBot(p:Pilot,dt:number){
 if(p.abandoned)return
 if(p.finish){
  const d=race.time-p.finish
  if(d<3){p.control.gas=0;p.control.brake=.27;p.control.steer=clamp(angle(course(p.d+6).a-p.car.a)*2,-1,1);integrate(p.car,p.control,dt)}
  return
 }
 plan(p,dt)
 integrate(p.car,p.control,dt)
 if(p.wait<=0&&Math.abs(p.car.v)<1&&!(p.traffic&&redLight(p.d)))p.stuck+=dt
 else p.stuck=0
 if(p.traffic){
  if(p.stuck>4.2){p.control.steer=0;p.stuck=0}
 }else if(p.stuck>4.2||race.time-p.lastGateTime>42){
  // Perto do jogador, o rival tenta sair com ré e esterço.
  if(p.recoveries>=3)p.abandoned=true
  else if(Math.hypot(state.x-p.car.x,state.z-p.car.z)<72){
   p.recoveries++;p.lastGateTime=race.time
   if(p.stuck>4.2){
    p.control.recover=true;p.control.gas=0;p.control.brake=.75
    p.control.steer=-Math.sign(p.side);p.think=1.4;p.stuck=0
   }
  }
  else respawn(p)
 }
}
export function step(dt:number,auto:boolean){
 const c=state
 clock+=dt
 const parked=track.orla&&foot()
 if(parked||auto&&track.orla){
  c.v=0
 }else if(auto){
  const speed=track.id?18:9
  distance=(distance+speed*dt)%(track.id?lap:cityLap)
  Object.assign(c,track.id?route(distance):avenue(distance),{v:speed,gas:.2,rpm:2600})
  c.steer+=(Math.atan(c.k*2.7)-c.steer)*dt*9
  c.spin-=speed*dt/.36;c.rearSpin=c.spin
 }else{
  if(race.active&&race.count>0){
   race.count=Math.max(0,race.count-dt)
   c.gas=keys.has('up')||analog.gas>.6?.65:0
   c.rpm=930+c.gas*4550
   if(!race.count&&!c.gas)c.launch=0
   return
  }
  if(race.active)race.time+=dt
  const input:Input={analog:!!analog.steer,steer:analog.steer||Number(keys.has('right'))-Number(keys.has('left')),
   gas:keys.has('up')?1:analog.gas,brake:keys.has('down')?1:analog.brake,boost:analog.boost||keys.has("boost"),hand:analog.hand||keys.has('brake')}
  c.draft=0
  for(const o of bots){
   if(o.finish||o.abandoned||Math.abs(o.car.lift-c.lift)>3)continue
   const dx=o.car.x-c.x,dz=o.car.z-c.z,f=dx*Math.sin(c.a)-dz*Math.cos(c.a)
   if(f>4&&f<22&&Math.abs(dx*Math.cos(c.a)+dz*Math.sin(c.a))<1.5)c.draft=clamp((22-f)/14)
  }
  const x=c.x,z=c.z
  integrate(c,input,dt,true)
  if(track.orla&&!track.farol)protectWalkers(c,x,z)
 }
 if(track.orla&&!track.farol){
  updateOrlaTraffic(orlaTraffic,c,dt,clock)
  if(people.length)tickPeople(c,traffic,dt,keys.has('horn'),clock)
  if(parked)tickWalk(dt,c,people,traffic)
 }
 else for(const p of all)if(p!==player)driveBot(p,dt)
 for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){
  const a=all[i],b=all[j]
  if(((auto||parked)&&a===player)||a.finish||b.finish||a.abandoned||b.abandoned)continue
  collide(a.car,b.car)
 }
 if(track.orla&&!track.farol)return
 for(const p of all)locate(p)
 if(!race.active||auto)return
 race.peak=Math.max(race.peak,groundSpeed(c)*3.6)
 if(config.mode===4&&(!run.length||ghostTime()-run[run.length-1][0]>=.075-1e-6))
  run.push([ghostTime(),c.x,c.z,c.a])
 if(config.mode===5){
  if(c.impact>.25||c.contact>0||Math.abs(c.slip)>.7){race.combo=1;signChange=0}
  else if(c.drift>.28&&c.v>6){
   if(signChange*c.slip<0)race.combo+=.35
   signChange=Math.sign(c.slip)
   race.combo=Math.min(5,race.combo+dt*.32);race.score+=dt*c.v*(Math.abs(c.slip)+.1)*race.combo*12
  }else race.combo=Math.max(1,race.combo-dt*.37)
 }
 for(const p of standings)judge(p,dt)
 const prior=race.position
 standings.sort((a,b)=>Number(a.abandoned)-Number(b.abandoned)||
  (a.finish||b.finish?(a.finish||Infinity)-(b.finish||Infinity):b.progress-a.progress))
 race.position=standings.indexOf(player)+1
 if(prior>race.position&&race.time>2&&c.v>12&&!c.contact&&race.time>player.idle){
  c.boost=clamp(c.boost+.11);player.idle=race.time+3
 }
 if(player.finish){race.done=true;race.active=false}
}
