export const orlaName='Orla Solar'
export const orlaSpawn={x:-55,z:38,a:0,k:0}
export const orlaPuddle={x:-30,z:-24}
export const orlaShore=-110

type Node=[x:number,z:number]
export type StreetPoint={x:number,z:number,a:number,k:number}
type Segment={at:number,length:number,point:(d:number)=>StreetPoint}
const heading=(a:Node,b:Node)=>Math.atan2(b[0]-a[0],a[1]-b[1])
const wrap=(d:number,length:number)=>(d%length+length)%length
const turnAngle=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))

function street(nodes:Node[],width:number,radius=0){
 const segments:Segment[]=[]
 let length=0
 function segment([x,z]:Node,a:number,k:number,distance:number){
  const point=(d:number)=>{
   const b=a+k*d
   return {x:x+(k?(Math.cos(a)-Math.cos(b))/k:Math.sin(a)*d),
    z:z-(k?(Math.sin(b)-Math.sin(a))/k:Math.cos(a)*d),a:b,k}
  }
  segments.push({at:length,length:distance,point})
  length+=distance
 }
 const loop=radius>0
 if(loop){
  const corners=nodes.map(([x,z],i)=>{
   const a=heading(nodes[(i+nodes.length-1)%nodes.length],nodes[i])
   const turn=turnAngle(heading(nodes[i],nodes[(i+1)%nodes.length])-a)
   const trim=radius*Math.abs(Math.tan(turn/2))
   return {start:[x-Math.sin(a)*trim,z+Math.cos(a)*trim] as Node,
    end:[x+Math.sin(a+turn)*trim,z-Math.cos(a+turn)*trim] as Node,a,turn}
  })
  corners.forEach(({start,end,a,turn},i)=>{
   segment(start,a,Math.sign(turn)/radius,Math.abs(turn)*radius)
   const next=corners[(i+1)%corners.length].start
   segment(end,a+turn,0,Math.hypot(next[0]-end[0],next[1]-end[1]))
  })
 }else{
  const [a,b]=nodes
  segment(a,heading(a,b),0,Math.hypot(b[0]-a[0],b[1]-a[1]))
 }
 return {width,length,loop,point(d:number,lane=0){
  const s=loop?wrap(d,length):Math.max(0,Math.min(d,length))
  const part=segments.find(p=>s<p.at+p.length)??segments[segments.length-1]
  const p=part.point(s-part.at)
  p.x+=Math.cos(p.a)*lane;p.z+=Math.sin(p.a)*lane
  return p
 }}
}

const block={x:46,z:0,hx:76,hz:86,radius:16,width:9}
export const orlaJunction={x:block.x,z:block.z,stopLine:12}
const left=block.x-block.hx,right=block.x+block.hx,top=block.z-block.hz,bottom=block.z+block.hz
const perimeter:Node[]=[[left,top],[right,top],[right,bottom],[left,bottom]]
const north:Node[]=[perimeter[0],perimeter[1],[right,block.z],[left,block.z]]
const west:Node[]=[perimeter[0],[block.x,top],[block.x,bottom],perimeter[3]]
const roundabout={x:-81,z:0,radius:16,width:6.4}
const parking={x:-58,z:32,hx:17,hz:17,radius:3}
function straight(from:Node,to:Node,width:number){
 const [x,z]=from,dx=to[0]-x,dz=to[1]-z,distance=dx*dx+dz*dz
 return {...street([from,to],width),x,z,dx,dz,clearance(px:number,pz:number){
  const t=Math.max(0,Math.min(1,((px-x)*dx+(pz-z)*dz)/distance))
  return width-Math.hypot(px-(x+dx*t),pz-(z+dz*t))
 }}
}
// As duas últimas curvas da Volta do Farol trazem o carro de volta para o lado do mar.
export const farol=street([perimeter[3],perimeter[0],perimeter[1],[right,0],[block.x,0],[block.x,bottom]],7,12)
const outer=street(perimeter,block.width,block.radius)
const cross=straight([roundabout.x+roundabout.radius,block.z],[right,block.z],8.5)
const avenue=straight([block.x,top],[block.x,bottom],8)
const driveway=straight([orlaSpawn.x,block.z],[orlaSpawn.x,parking.z-10],5.2)
export const orlaStreets=[outer,cross,avenue,driveway,{
 width:roundabout.width,length:2*Math.PI*roundabout.radius,loop:true,
 point(d:number,lane=0){
  const a=d/roundabout.radius,r=roundabout.radius-lane
  return {x:roundabout.x+r*Math.cos(a),z:roundabout.z+r*Math.sin(a),a:a+Math.PI,k:1/roundabout.radius}
 }
}]
// As vias novas alimentam tanto a máscara do asfalto quanto as rotas do guia.
const extensions=[
 ...[-86,0,86].map(z=>straight([122,z],[310,z],8)),
 ...[162,310].map(x=>straight([x,-282],[x,86],8)),
 ...[46,122].map(x=>straight([x,-282],[x,-86],8)),
 ...[-180,-282].map(z=>straight([-70,z],[310,z],8)),
 straight([-70,-282],[-70,-180],8),
 ...[[186,0],[16,-180],[286,-180]].map(([x,z])=>straight([x,z],[x,z+22],8))
]
orlaStreets.push(...extensions)
const outlines=orlaStreets.map(road=>{
 const count=road.loop?Math.ceil(road.length/2):1
 const points=Array.from({length:count+1},(_,i)=>road.point(road.length*i/count))
 return {width:road.width,loop:road.loop,points}
})

function roundedBox(x:number,z:number,hx:number,hz:number,radius:number){
 const u=Math.abs(x)-hx+radius,v=Math.abs(z)-hz+radius
 return Math.hypot(Math.max(0,u),Math.max(0,v))+Math.min(0,Math.max(u,v))-radius
}
export function centerClearance(x:number,z:number){
 return Math.max(
  outer.width-Math.abs(roundedBox(x-block.x,z-block.z,block.hx,block.hz,block.radius)),
  cross.clearance(x,z),avenue.clearance(x,z),driveway.clearance(x,z),
  roundabout.width-Math.abs(Math.hypot(x-roundabout.x,z)-roundabout.radius),
  -roundedBox(x-parking.x,z-parking.z,parking.hx,parking.hz,parking.radius)
 )
}
export function orlaClearance(x:number,z:number){
 let free=centerClearance(x,z)
 if(x>109||z< -73)for(const s of extensions){
  if((!s.dx?Math.abs(x-s.x):Math.abs(z-s.z))<s.width-free)free=Math.max(free,s.clearance(x,z))
 }
 return free
}
export function paintOrla(ctx:CanvasRenderingContext2D,fill:string,border=0){
 ctx.strokeStyle=ctx.fillStyle=fill
 ctx.lineCap=ctx.lineJoin='round'
 for(const road of outlines){
  ctx.beginPath()
  for(const [i,p] of road.points.entries()){
   if(i)ctx.lineTo(p.x,p.z);else ctx.moveTo(p.x,p.z)
  }
  if(road.loop)ctx.closePath()
  ctx.lineWidth=2*(road.width+border);ctx.stroke()
 }
 ctx.beginPath()
 ctx.roundRect(parking.x-parking.hx-border,parking.z-parking.hz-border,
  2*(parking.hx+border),2*(parking.hz+border),parking.radius+border)
 ctx.fill()
}
export const limits={west:-109,east:324,north:-296,south:98}
const {west:lo,east:hi,north:minZ,south:maxZ}=limits
export const orlaBounds={cx:(lo+hi)/2,cz:(minZ+maxZ)/2,span:Math.max(hi-lo,maxZ-minZ)}
export const neighborhoods=['Centro Solar','Praça das Palmeiras','Marina do Farol','Vila Mirante']
export const zone=(x:number,z:number)=>+(x>145)+2*+(z< -101)
export type OrlaAxis='east-west'|'north-south'
export function orlaGreen(axis:OrlaAxis,clock:number){
 const phase=clock%24
 return axis==='east-west'?phase<10:phase>=12&&phase<22
}
const coast:Node[]=[[-70,-282],[46,-282],[46,-180],[-70,-180]]
const village:Node[]=[[162,-282],[310,-282],[310,-180],[162,-180]]
const square:Node[]=[[162,-86],[310,-86],[310,86],[162,86]]
export const orlaLanes=[perimeter,north,west,coast,village,square].flatMap(nodes=>[nodes,[...nodes].reverse()].map(
 points=>street(points,0,nodes===perimeter?block.radius:12)
))
