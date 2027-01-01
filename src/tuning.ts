export const cars=[
 {name:'Solar GT',type:'Cupê',hp:493,top:310,m:1430,base:2.86,cg:.49,front:.51,drive:'RWD',brakes:13.6,grip:1.16,paint:'#d91420'},
 {name:'Vértice RS',type:'Superesportivo',hp:912,top:385,m:1480,base:2.99,cg:.39,front:.44,drive:'AWD',brakes:15.2,grip:1.34,paint:'#ff850e'},
 {name:'Brisa XR',type:'Hatch',hp:314,top:265,m:1165,base:2.49,cg:.55,front:.61,drive:'FWD',brakes:12.9,grip:1.09,paint:'#2ba3f3'},
 {name:'Vulcano V8',type:'Muscle',hp:713,top:340,m:1790,base:3.12,cg:.57,front:.56,drive:'RWD',brakes:12.2,grip:1.04,paint:'#8742be'},
 {name:'Atlas R',type:'Rali',hp:577,top:295,m:1350,base:2.62,cg:.59,front:.55,drive:'AWD',brakes:14.2,grip:1.24,paint:'#61cc83'},
 {name:'Eclipse S',type:'Elétrico',hp:1120,top:400,m:1950,base:3.05,cg:.37,front:.49,drive:'AWD',brakes:14.8,grip:1.26,paint:'#eceadf'}
]

export const thrust=[7.82,11.62,5.69,8.53,7.23,13.35]
export const ratios=[0,.229,.327,.433,.54,.658,.78,.91,1.067]
export const original={
 cap:0,stage:0,ecu:0,pedal:100,intake:0,exhaust:0,induction:0,pressure:0,cooler:0,internals:0,curve:0,cut:0,
 final:100,g1:100,g2:100,g3:100,g4:100,g5:100,g6:100,g7:100,g8:100,shift:0,
 diff:0,accLock:35,coastLock:15,drive:0,split:50,brakes:0,force:100,bias:60,hand:100,
 tire:0,width:100,profile:100,rim:0,ride:0,spring:100,damper:100,bar:100,steer:100,camber:0,toe:0,
 weight:0,wing:0,lip:0,diffuser:0,balance:50,boost:100,tank:100,duration:100,
 kit:0,caliper:0,tips:0
}
export type Tune=typeof original
export type Key=keyof Tune
export const limits:Record<Key,[number,number]>={
 cap:[0,2500],stage:[0,3],ecu:[0,20],pedal:[75,130],intake:[0,2],exhaust:[0,2],induction:[0,2],pressure:[0,15],cooler:[0,2],internals:[0,2],curve:[-10,10],cut:[-500,1000],
 final:[75,130],g1:[90,110],g2:[90,110],g3:[90,110],g4:[90,110],g5:[90,110],g6:[90,110],g7:[90,110],g8:[90,110],shift:[0,2],
 diff:[0,2],accLock:[0,100],coastLock:[0,100],drive:[0,3],split:[15,85],brakes:[0,2],force:[75,125],bias:[45,75],hand:[70,140],
 tire:[0,4],width:[90,115],profile:[85,115],rim:[-1,1],ride:[-4,5],spring:[70,145],damper:[70,145],bar:[70,140],steer:[80,130],camber:[-4,1],toe:[-3,3],
 weight:[0,3],wing:[0,2],lip:[0,1],diffuser:[0,1],balance:[35,65],boost:[80,145],tank:[80,150],duration:[70,130],
 kit:[0,2],caliper:[0,4],tips:[0,2]
}
const keys=Object.keys(original) as Key[]
const cosmetic:Key[]=['kit','caliper','tips']
export function validate(id:number,data:Partial<Tune>={}){
 const t={...original}
 for(const k of keys){
  const v=data?.[k],[lo,hi]=limits[k]
  if(typeof v==='number'&&Number.isFinite(v))t[k]=Math.min(hi,Math.max(lo,Math.round(v)))
 }
 if(id===5)for(const k of ['intake','exhaust','induction','internals','tips','shift','g1','g2','g3','g4','g5','g6','g7','g8','drive'] as Key[])t[k]=original[k]
 if(!t.induction){t.pressure=0;if(id!==5)t.cooler=0}
 else if(!t.pressure)t.pressure=1
 if(t.diff!==1){t.accLock=35;t.coastLock=15}
 if(['', 'FWD','RWD','AWD'][t.drive]===cars[id].drive)t.drive=0
 if((t.drive||cars[id].drive!=='AWD')&&t.drive!==3)t.split=50
 if(!t.wing&&!t.lip&&!t.diffuser)t.balance=50
 return t
}
export const names=['Original','Rua esportiva','Pista','Drift','Arrancada','Neve e gelo','Preparação extrema']
export function preset(id:number,i:number){
 const street={stage:1,ecu:6,intake:1,exhaust:1,brakes:1,tire:1,shift:1,pedal:110,spring:110}
 const circuit={...street,stage:2,ecu:10,tire:2,brakes:2,diff:1,weight:2,wing:1,lip:1,ride:-2,bar:116,spring:125,damper:116,width:108,shift:2,camber:-2}
 const setups:Partial<Tune>[]=[{},street,circuit,
  {...street,stage:2,drive:2,split:15,tire:3,diff:2,steer:128,hand:130,final:115,curve:6,bar:120,kit:1},
  {...street,stage:3,induction:2,pressure:11,cooler:2,drive:3,diff:1,accLock:78,weight:3,width:115,final:112,shift:2,boost:140,duration:82,g1:105},
  {...street,drive:3,tire:4,ride:4,spring:83,damper:92,bar:83,diff:1,accLock:60,pedal:90,final:107},
  {...circuit,stage:3,ecu:16,induction:1,pressure:13,cooler:2,intake:2,exhaust:2,internals:2,cut:600,final:86,weight:3,
   pedal:122,force:115,accLock:68,wing:2,diffuser:1,boost:135,tank:145,width:112,kit:2,caliper:2,tips:2}]
 return validate(id,setups[i])
}
export function derive(id:number,data:Partial<Tune>){
 const t=validate(id,data),base=cars[id],ev=id===5
 const drive=['','FWD','RWD','AWD'][t.drive]||base.drive
 const rpm=(ev?15500:7600)+t.cut
 const turbo=t.induction?t.pressure*(t.induction===1?.022:.019)*(1+t.cooler*.06):0
 const available=Math.round(base.hp*(1+t.stage*(ev?.092:.145)+t.ecu*(ev?.006:.008)+.021*(t.intake+t.exhaust)+.032*t.internals+turbo+(ev?t.cooler*.024:0)))
 if(t.cap<base.hp||t.cap>=available)t.cap=0
 const hp=t.cap||available
 const signature=keys.filter(k=>!cosmetic.includes(k)&&t[k]!==original[k]).map(k=>k+'='+t[k]).join(',')
 const m=Math.round(base.m*(1-.044*t.weight)+(t.drive===3?62:0))
 const radius=.36+t.rim*.009+(t.profile-100)*.00055
 const engine=!!(t.stage||t.ecu||t.curve||t.cut||t.intake||t.exhaust||t.internals||turbo||t.cooler||
  t.final!==100||t.rim||t.profile!==100||ratios.some((_,i)=>i&&t[('g'+i) as Key]!==100))
 const gearing=radius/.36*100/t.final*rpm/(ev?15500:7600)
 const gears=ratios.map((r,i)=>i?base.top/3.6*r*gearing*100/t[('g'+i) as Key]:base.top/3.6*gearing)
 // Mantém a velocidade de troca em ordem mesmo quando o ajuste de duas marchas vizinhas se cruza.
 for(let i=2;i<=8;i++)gears[i]=Math.max(gears[i],gears[i-1]*1.045)
 // Força nas rodas por marcha, tomando a transmissão original como referência.
 const effort=gears.map((speed,i)=>1+.48*((ratios[i]||1)*base.top/3.6*rpm/(ev?15500:7600)/speed-1)+t.curve*.006)
 const aero=t.wing*.075+t.lip*.045+t.diffuser*.055
 const drag=1+aero*.34+(t.width-100)*.001+Math.abs(t.toe)*.004
 const terminal=base.top*Math.cbrt(hp/base.hp/drag)
 const top=Math.min(470,terminal,ev?base.top*gearing:gears[8]*3.6*1.018)
 const diff=t.diff===2?1:t.diff?t.accLock/100:0,coast=t.diff===2?1:t.diff?t.coastLock/100:0
 const grip=(1+.0019*(t.width-100)-.0009*(t.profile-100)-.009*Math.abs(t.camber)+t.toe*.003)
 const traction=thrust[id]*Math.pow(hp/base.hp*base.m/m,.53)*(1+diff*.07)*(t.drive===3?1.14:t.drive===1?.91:1)
 const brakeGain=(1+t.brakes*.115)*t.force/100*(1-Math.abs(t.bias-60)*.006)
 const spec={...base,hp,drive,m,top,brakes:base.brakes*brakeGain,grip:base.grip*grip,cg:base.cg+t.ride*.01}
 return {id,t,spec,engine,signature,rpm,radius,gears,effort,aero,drag,traction,diff,coast,
  front:drive==='FWD'?1:drive==='RWD'?0:t.split/100,
  boost:7.8*t.boost/t.duration,seconds:4.5*t.tank*t.duration/10000,
  shift:[.064,.042,.024][t.shift],limit:1.13+(t.boost-100)*.00045,
  visual:[t.rim,t.width,t.profile,t.camber,t.kit,t.caliper,t.tips,t.wing,t.lip,t.diffuser].join('/')}
}
// A meta de potência escolhe as melhorias do motor por etapas e limita a potência ao valor pedido.
export function requestPower(id:number,t:Tune,cv:number){
 const requested=Math.max(cars[id].hp,Math.round(cv))
 const parts={stage:0,ecu:0,intake:0,exhaust:0,internals:0,induction:0,pressure:0,cooler:0,cap:0}
 const steps=[{stage:1},{ecu:10},{stage:2},{intake:2,exhaust:2},{stage:3},{internals:2,ecu:20},{induction:1,pressure:8,cooler:2},{pressure:15}]
 for(const step of steps){
  if(derive(id,parts).spec.hp>=requested)break
  Object.assign(parts,step)
 }
 return derive(id,{...t,...parts,cap:requested}).t
}
export type Setup=ReturnType<typeof derive>
export function output(s:Setup,rev:number){
 const r=Math.min(1,Math.max(0,rev)),t=s.t
 if(!s.engine)return s.id===5?Math.min(1,r*3):r*(1.08+.23*Math.sin(Math.PI*r*.89))/(1.08+.23*Math.sin(Math.PI*.89))
 if(s.id===5)return Math.min(1,r*(3+t.curve*.1))
 const shape=t.curve*.018+(t.induction===2?.08:t.induction===1?-.08:0)
 return Math.min(1,r*(1+(1-r)*(1.4+shape*3)))
}
const dryGrip=[1,1.065,1.13,.95,.94],wetGrip=[1,1.015,.86,.92,1.05],winterGrip=[1,.93,.8,.91,1.31]
export function tireFactor(compound:number,wet:boolean,ice:number,snow:number){
 if(!compound)return 1
 const paved=(wet?wetGrip:dryGrip)[compound]
 return paved+(Math.min(1,ice+snow))*(winterGrip[compound]-paved)
}
export const installed=cars.map((_,id)=>derive(id,{}))
export const effective=(id:number)=>installed[id].signature?installed[id]:undefined
export type Paint={paint:string,finish:number,rims:number}
export type Saved=Paint & {name:string,t:Tune}
export const preview:{setup?:Setup,style?:Paint}={}
export const slots:Saved[][]=cars.map(()=>[])
export function restoreTunes(data:unknown){
 const book=data as {version:number,vehicles:{t:Tune,slots:Saved[]}[]}
 if(book?.version!==1||!Array.isArray(book.vehicles))return
 cars.forEach((car,id)=>{
  const entry=book.vehicles[id]
  installed[id]=derive(id,entry?.t)
  slots[id]=Array.isArray(entry?.slots)?entry.slots.slice(0,8).filter(v=>typeof v?.name==='string').map(v=>({
   name:v.name.slice(0,24),t:validate(id,v.t),paint:typeof v.paint==='string'&&/^#[0-9a-f]{6}$/i.test(v.paint)?v.paint:car.paint,
   finish:[0,1,2,3].includes(v.finish)?v.finish:0,rims:[0,1,2,3].includes(v.rims)?v.rims:0
  })):[]
 })
}
export function snapshot(){
 return {version:1,vehicles:installed.map(({t},id)=>({t,slots:slots[id]}))}
}
