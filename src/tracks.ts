import {alpineHeight,lookout} from './winter.ts'
import {centerClearance,farol,orlaClearance,orlaPuddle} from './orla.ts'

export const clamp=(n:number,l=0,h=1)=>Math.max(l,Math.min(h,n))
export const angle=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
export const maps=['Baía Solar','Neon Metropolis','Serra Dourada','Vale do Gelo']
export const conditions=['Céu limpo','Nublado','Chuva leve','Chuva forte','Neblina','Neve']
export const times=['Manhã','Meio-dia','Pôr do sol','Noite']
export const track={id:0,weather:0,time:2,width:9,variant:0,orla:false,farol:false}
export const rain=()=>track.weather===2?.5:track.weather===3?1:0
export function wet(x:number,z:number){
 if(track.orla)return ((x-orlaPuddle.x)/6.6)**2+((z-orlaPuddle.z)/9.8)**2<.77
 return rain()>0||track.id===1||track.id===0&&((x-130)/6.6)**2+(z/9.8)**2<.77
}
export const height=(x:number,z:number,id=track.id)=>id===3?alpineHeight(x,z):id===2?54*Math.sin(x*.0023)+48*Math.cos(z*.0025)+15*Math.sin((x+z)*.0031):0
export function slope(x:number,z:number,a:number,id=track.id){
 return id>=2?height(x+Math.sin(a)*.5,z-Math.cos(a)*.5,id)-height(x-Math.sin(a)*.5,z+Math.cos(a)*.5,id):0
}
export type Point={x:number,z:number,a:number,k:number}
const lengths=[168,Math.PI*13,80,Math.PI*13,168,Math.PI*13,80,Math.PI*13]
export const cityLap=lengths.reduce((a,b)=>a+b,0)
export function avenue(s:number){
 let x=0,z=84,a=0,k=0
 for(let i=0;i<8;i++){
  const d=Math.min(s,lengths[i])
  k=i%2/26
  if(k){x+=(Math.cos(a)-Math.cos(a+k*d))/k;z-=(Math.sin(a+k*d)-Math.sin(a))/k;a+=k*d}
  else{x+=d*Math.sin(a);z-=d*Math.cos(a)}
  s-=d
  if(s<=0)break
 }
 return {x,z,a,k}
}


// Distâncias em metros. Cada curva tem seu raio e liga as retas pela tangente.
type Node=[number,number,number?]
export const winterNames=['Misto alpino','Volta do lago','Travessia de gelo','Bosque técnico']
export const variants=['Principal','Curto','Alta velocidade','Técnico']
const corners:Node[][]=[
 [[0,-2090,205],[800,-2310,150],[1120,-2020,120],[1070,-1590,110],[1520,-1570,135],[1680,-1850,105],[2090,-1630,175],[2100,-750,196],[1680,-570,115],[1610,-220,90],[1860,100,112],[1730,440,180],[1100,610,125],[820,355,93],[510,560,105],[0,465,165]],
 [[0,-3280,325],[1150,-3650,300],[1870,-2970,205],[1490,-2510,147],[1790,-2190,148],[2480,-2450,192],[2820,-2120,275],[2700,-1100,220],[2200,-720,138],[2540,-120,197],[2250,570,245],[1380,350,145],[1120,680,128],[580,735,155],[0,460,230]],
 [[0,-510,132],[-310,-810,120],[170,-1250,92],[-150,-1590,132],[450,-2010,98],[820,-1660,135],[1140,-1890,96],[1590,-1850,95],[2070,-1360,96],[2070,-1150,96],[1290,-1150,106],[1290,-900,106],[2070,-900,125],[2070,-560,125],[1430,-560,88],[1430,-360,88],[2010,-60,106],[1910,425,147],[1350,760,165],[1010,330,110],[630,555,120],[390,322,72],[0,465,103]],
 [[0,-582,139],[-211,-874,142],[168,-1164,127],[437,-1092,96],[636,-1405,142],[1054,-1450,176],[1354,-1080,149],[1030,-769,99],[1350,-578,114],[1247,-198,121],[826,-296,109],[637,-64,124],[994,218,105],[808,485,133],[430,307,123],[0,468,135]]
]
const short:Node[][]=[
 [[0,-760,120],[485,-930,137],[940,-530,118],[660,-180,91],[800,320,110],[0,420,118]],
 [[0,-1270,220],[1200,-1510,180],[1430,-1000,115],[900,-610,125],[1080,-170,152],[640,580,164],[0,420,140]],
 [[0,-510,122],[-310,-810,116],[170,-1250,87],[850,-1020,143],[710,-740,64],[300,-860,80],[280,-568,82],[920,-320,120],[790,320,142],[0,462,143]],
 [[0,-566,100],[282,-556,117],[284,-132,94],[530,55,96],[248,280,95],[0,235,92]]
]
const express:Node[][]=[
 [[0,-2090,254],[800,-2310,245],[2080,-1700,302],[2100,-750,310],[1730,440,260],[0,465,250]],
 [[0,-3280,325],[1150,-3650,312],[2820,-2120,390],[2700,-1100,326],[2250,570,425],[0,460,350]],
 [[0,-1670,260],[805,-1900,231],[2070,-1360,248],[1910,425,267],[1350,760,158],[0,465,270]],
 [[0,-147,100],[287,-503,153],[356,-872,155],[567,-1351,232],[1349,-1223,253],[1530,-570,274],[1320,199,296],[838,498,235],[0,413,202]]
]
const technical:Node[][]=[
 [[0,-720,102],[405,-1070,70],[1030,-1010,93],[1080,-740,82],[462,-800,74],[490,-470,79],[1160,-240,144],[920,390,115],[510,560,90],[0,465,135]],
 [[0,-1030,120],[810,-1660,112],[1460,-1550,107],[1180,-1030,103],[470,-1080,76],[410,-720,87],[1400,-415,130],[1200,-60,131],[640,-320,100],[585,369,110],[0,460,166]],
 [[0,-510,92],[-310,-810,84],[170,-1250,80],[1070,-1470,83],[1420,-1220,65],[410,-1000,63],[400,-770,61],[1530,-630,74],[1440,-380,77],[600,-490,96],[510,-215,71],[1160,42,93],[1020,444,90],[610,253,65],[0,465,92]],
 [[0,-581,100],[-153,-759,83],[86,-1065,95],[483,-936,83],[719,-1233,89],[1040,-1175,103],[1030,-835,87],[434,-686,93],[431,-475,88],[1055,-563,85],[1171,-310,94],[958,15,81],[545,-158,93],[492,58,82],[827,288,96],[528,479,105],[0,317,124]]
]
function circuit(nodes:Node[]){
 const parts=nodes.map(([x,z,r=140],i)=>{
  const b=nodes[(i+1)%nodes.length],a=nodes[(i+nodes.length-1)%nodes.length]
  const start=Math.atan2(x-a[0],a[1]-z),end=Math.atan2(b[0]-x,z-b[1])
  const turn=angle(end-start),ratio=Math.abs(Math.tan(turn/2))
  const trim=Math.min(r*ratio,.465*Math.min(Math.hypot(x-a[0],z-a[1]),Math.hypot(x-b[0],z-b[1])))
  const radius=trim/ratio
  return {x:x-trim*Math.sin(start),z:z+trim*Math.cos(start),a:start,k:Math.sign(turn)/radius,
   outX:x+trim*Math.sin(end),outZ:z-trim*Math.cos(end),end,len:Math.abs(turn)*radius}
 })
 const result:Point[]=[]
 let t=0
 const segment=(x:number,z:number,a:number,k:number,len:number)=>{
  for(;t<len;t++){
   const q=a+t*k
   result.push({x:x+(k?(Math.cos(a)-Math.cos(q))/k:Math.sin(a)*t),
    z:z-(k?(Math.sin(q)-Math.sin(a))/k:Math.cos(a)*t),a:q,k})
  }
  t-=len
 }
 segment(0,84,0,0,84-parts[0].z)
 parts.forEach((p,i)=>{
  segment(p.x,p.z,p.a,p.k,p.len)
  const next=parts[i+1]||{x:0,z:84}
  segment(p.outX,p.outZ,p.end,0,Math.hypot(next.x-p.outX,next.z-p.outZ))
 })
 // Espalha o erro de arredondamento da distância pela reta final
 // para fechar a volta sem um degrau no ponto de largada.
 for(let j=1;j<=96;j++)result[result.length-j].z+=t*(1-j/96)
 return result
}
export const layouts=[corners,short,express,technical].map(group=>group.map(circuit))
const farolRoads=layouts[0].slice()
farolRoads[0]=Array.from({length:Math.round(farol.length)},(_,i)=>farol.point(i*farol.length/Math.round(farol.length)))
export let roads=layouts[0],path=roads[0],lap=path.length
export const widths=[10,12,9,9.5]
const cells=new Map<number,number[]>()
const grid=(x:number,z:number)=>Math.floor(x/24)*10000+Math.floor(z/24)
export const wrap=(s:number)=>(s%lap+lap)%lap
export const gap=(s:number)=>wrap(s+lap*.5)-lap*.5
let previous:Point[]|undefined
export const defaultWeather=[0,2,0,5],defaultTime=[2,3,0,2]
export function setTrack(id:number,weather=defaultWeather[id],time=defaultTime[id],variant=0,trial=false){
 Object.assign(track,{id,time,weather,width:trial?farol.width:widths[id],variant,orla:trial,farol:trial})
 roads=trial?farolRoads:layouts[variant];path=roads[id];lap=path.length
 if(previous===path)return
 previous=path
 cells.clear()
 for(let i=0;i<lap;i+=6){
  const p=path[i],key=grid(p.x,p.z)
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
   const k=key+dx*10000+dz
   if(!cells.has(k))cells.set(k,[])
   cells.get(k)!.push(i)
  }
 }
}
setTrack(0)
export function route(s:number,offset=0,id=track.id):Point{
 const road=roads[id],d=((s%road.length)+road.length)%road.length
 const i=Math.floor(d),t=d-i,a=road[i],b=road[(i+1)%road.length]
 const heading=a.a+t*angle(b.a-a.a)
 return {x:a.x+t*(b.x-a.x)+Math.cos(heading)*offset,z:a.z+t*(b.z-a.z)+Math.sin(heading)*offset,a:heading,k:a.k}
}
export function nearest(x:number,z:number){
 let min=Infinity,index=0
 const bucket=cells.get(grid(x,z))
 const list=bucket||[]
 for(let j=0;j<(bucket?list.length:path.length);j+=bucket?1:6){
  const i=bucket?list[j]:j,p=path[i]
  const d=(x-p.x)**2+(z-p.z)**2
  if(d<min){min=d;index=i}
 }
 const p=path[index]
 return wrap(index+clamp((x-p.x)*Math.sin(p.a)-(z-p.z)*Math.cos(p.a),-4,4))
}
export const skyway=(x:number)=>9*clamp((186-Math.abs(x))/156)
export const hasBridge=(id=track.id,v=track.variant)=>id<2&&v!==1&&v!==3
export const tunnelAt=(s:number,id=track.id)=>id===0?s>1260&&s<1530:id===1?s>1690&&s<2180||s>2790&&s<3010&&track.variant===0:id===2&&s>920&&s<1130
export function townRoad(x:number,z:number,id=track.id){
 if(id!==0)return -Infinity
 const u=Math.abs(x-66),v=Math.abs(z),a=u-40,b=v-84
 const border=Math.hypot(Math.max(0,a),Math.max(0,b))+Math.min(0,Math.max(a,b))-26
 return Math.max(9-Math.abs(border),Math.min(8.6-u,111-v),Math.min(8.6-v,67-u),7.8-Math.abs(Math.hypot(x+50,z)-50))
}
export function clearance(x:number,z:number,deck=false){
 if(track.orla){
  if(!track.farol)return orlaClearance(x,z)
  const curb=centerClearance(x,z)
  const p=route(nearest(x,z))
  return Math.min(curb,track.width-Math.hypot(x-p.x,z-p.z))
 }
 const u=Math.abs(x),v=Math.abs(z+750)
 if(deck&&u<175)return Math.min(10-v,175-u+10)
 let space=townRoad(x,z)
 if(hasBridge()){
  if(u>170)space=Math.max(space,Math.min(10-v,270-u))
  space=Math.max(space,Math.min(10-Math.abs(u-260),170-v),Math.min(10-Math.abs(v-160),270-u))
 }
 if(!cells.has(grid(x,z)))return space
 const s=nearest(x,z),p=route(s)
 const extra=insideLane(s)
 if(extra){
  const lateral=(x-p.x)*Math.cos(p.a)+(z-p.z)*Math.sin(p.a)
  const limit=track.width+extra
  if(extra>=9.99&&insideLane(s-12)&&insideLane(s+12)){
   const island=Math.abs(lateral-track.width-.6)-.35
   return Math.min(island,limit-lateral,lateral+track.width)
  }
  return Math.min(limit-lateral,lateral+track.width)
 }
 return Math.max(space,track.width-Math.hypot(x-p.x,z-p.z))
}
// A faixa interna é separada da pista principal e contorna a primeira curva longa.
export function insideLane(s:number,id=track.id,v=track.variant){
 if(id===3)return lookout(s)
 if(v!==0||id===2)return 0
 const entry=id===0?2018:3128,end=id===0?2285:3537
 const t=clamp(Math.min(s-entry+180,end+180-s)/160)
 return 10*t*t*(3-2*t)
}
export const onRoad=(x:number,z:number)=>clearance(x,z)>.85
