import * as T from 'three'
import {box,sign,flat,standard,batch,mesh} from './util'
import {exhibitions} from './guide'
import {cullCells} from './quarters'
import {places,at,obstacle} from './district'

export function shops(root){
 const inside:((distance:number,range:number,time:number)=>void)[]=[],facade=new T.Group()
 root.add(facade)
 const glass=new T.MeshStandardMaterial({color:0x88caca,roughness:.18,metalness:.4,transparent:true,opacity:.19,depthWrite:false})
 const bulb=flat(0xffdf94),cylinder=new T.CylinderGeometry(1,1,1,12)
 places.forEach((s,id)=>{
  let g=new T.Group(),survey=false,registered=false
  const fish:T.Group[]=[]
  const paint=new Map<number,any>()
  function mat(c:number){
   if(!paint.has(c)){
    const m=standard(c)
    m.userData.palette='shop';m.emissive.setHex(0x442113);m.emissiveIntensity=.55
    paint.set(c,m)
   }
   return paint.get(c)
  }
  const wood=0x9d4e2d,cream=0xffe2b6,ink=0x232435,green=0x236060,tile=0xe5b884,accent=s.color
  function block(c:any,u:number,y:number,d:number,w:number,h:number,l:number,solid=false,parent=g){
   const p=at(s,u,d)
   if(solid&&!registered)obstacle(p.x,p.z,w,l,y+h/2,Math.max(0,y-h/2))
   if(survey)return
   const b=box(parent,typeof c==='number'?mat(c):c,p.x,y,p.z,w,h,l)
   if(c.map)b.rotation.y=s.face>0?0:Math.PI
   return b
  }
  function round(c:any,u:number,y:number,d:number,r:number,h:number){
   const p=at(s,u,d)
   if(survey)return
   mesh(g,cylinder,typeof c==='number'?mat(c):c,p.x,y,p.z).scale.set(r,h,r)
  }
  const outer=(...args:Parameters<typeof block>)=>{args[8]=facade;return block(...args)}
  outer(tile,0,.06,-1.25,12.8,.12,2.5)
  outer(cream,0,.11,4.5,12,.22,9)
  outer(cream,0,2.2,8.9,12,4.4,.2,true)
  outer(cream,0,4.2,4.5,12.45,.3,9.6,true)
  outer(accent,0,4.55,4.5,12.18,.5,9.18)
  outer(ink,0,3.67,0,12,.86,.27,true)
  outer(sign(s.name.toUpperCase(),'#fff3d0','#'+accent.toString(16).padStart(6,'0'),75),0,4.05,-.26,6.9,1.27,.22)
  for(const a of [-1,1]){
   outer(cream,5.9*a,2.12,4.5,.2,4.24,9,true)
   outer(wood,5.77*a,1.79,0,.46,3.58,.34,true)
   outer(ink,1.38*a,1.79,0,.15,3.58,.32,true)
   outer(accent,3.53*a,.42,0,4.2,.55,.3,true)
   outer(glass,3.53*a,1.97,0,4.2,2.55,.06,true)
   outer(ink,3.53*a,1.97,0,.065,2.55,.09)
   outer(bulb,1.23*a,1.78,-.11,.045,2.84,.05)
   for(let j=0;j<4;j++)outer(wood,a*5.77,2.1,1+j*2,.08,3.9,.14)
  }
  for(let k=-10;k<=10;k++){
   const c=k%2?cream:accent
   outer(c,k*.57,3.28,-.81,.57,.11,1.63).rotation.x=s.face*.16
   outer(c,k*.57,3.04,-1.6,.57,.22,.074)
  }
  function furnish(){
  for(let i=-5;i<=5;i++)block(tile,i,.223,4.5,.018,.005,9)
  for(let i=1;i<9;i++)block(tile,0,.224,i,12,.005,.018)
  for(const u of [-3,0,3])for(const d of [2,6]){
   round(ink,u,3.78,d,.021,.64);round(accent,u,3.46,d,.29,.25);round(bulb,u,3.31,d,.253,.08)
  }
  block(green,0,1.98,8.77,11.6,3.51,.045)
  for(let i=0;i<40;i++)block(wood,-2.38+i*.122,.73,5.01,.105,1,.1)
  block(wood,0,.73,5.5,4.9,1,.9,true)
  block(ink,0,1.28,5.5,5.07,.13,1.13,true)
  block(ink,1.7,1.57,5.34,.53,.45,.12)
  block(0x69cacb,1.7,1.58,5.268,.45,.32,.03)
  block(wood,0,.72,8.38,9.7,1,.68,true)
  block(cream,0,1.26,8.38,9.75,.09,.73)
  if(!survey)block(sign(s.name,'#ffe4b8','#154041'),0,2.85,8.69,4.2,1.06,.06)
  for(const a of [-1,1]){
   block(wood,a*3.94,2.24,8.48,2.7,.078,.47)
   for(let i=-3;i<=3;i++){
    const u=a*3.94+i*.33
    round(i%2?cream:accent,u,2.52,8.5,.12,.48)
    round(ink,u,2.8,8.5,.08,.09)
   }
  }
  if(s.id==='mira'){
   block(cream,-.43,1.44,5.46,3.76,.15,.81)
   for(let k=0;k<6;k++){
    const u=-1.95+k*.6
    round([0xffada5,0x693323,0xfcdf87,0xb4debb,0xae7392,cream][k],u,1.56,5.45,.245,.14)
    round(cream,u,1.68,5.45,.057,.12)
   }
   block(glass,-.43,1.69,5,3.76,.69,.05)
   for(const u of [-3.9,3.9]){
    const p=at(s,u,-2.7)
    round(wood,u,.92,-2.7,.75,.12);round(ink,u,.49,-2.7,.095,.86)
    obstacle(p.x,p.z,1.45,1.45,1)
    for(const a of [-1,1])block(cream,u+1.08*a,.395,-2.7,.48,.54,.51,true)
   }
  }
  if(s.id==='brisa'||s.id==='vento'){
   for(const a of [-1,1]){
    const u=4.2*a
    block(ink,u,.36,3.23,1.97,.24,1.31,true)
    block(ink,u,2.12,3.23,2,.065,.065)
    for(const k of [-1,1])block(ink,u+k*.91,1.26,3.23,.055,1.79,.066,true)
    for(let i=-3;i<=3;i++){
     const c=[green,cream,0xef5c25,0x4488de,0x8a3966,ink,tile][i+3]
     block(c,u+i*.23,1.49,3.23,.15,.92,.63)
     block(c,u+i*.23,1.78,3.23,.17,.32,.95)
     round(ink,u+i*.23,2.05,3.23,.035,.22)
    }
    block(ink,u,1.62,6.74,2.26,2.8,.26,true)
    if(a===1)block(survey?cream:id===2?standard(0xb3dcf2,.07,.93):0xb3dcf2,u,1.62,6.59,2,2.56,.09)
    else for(let j=0;j<12;j++)block(j%2?green:accent,u-1+j*.18,1.5,6.52,.19,2.55,.19,true)
   }
  }
  if(s.id==='solar'){
   for(const u of [-4,4]){
    block(ink,u,.72,5.4,1.91,1,.87,true)
    block(wood,u,1.32,5.4,2,.2,.99)
    block(ink,u,2.26,5.6,1.95,1.74,.08,true)
    for(let j=0;j<6;j++){
     const x=u-.75+j*.3
     block(cream,x,2.34,5.51,.05,.56,.05)
     block(0xf26b25,x,2.04,5.51,.1,.28,.12)
     block(cream,x,2.6,5.51,.18,.11,.06)
    }
    for(let i=0;i<4;i++)round(ink,u,.37+i*.26,2.07,.475,.25)
    const p=at(s,u,2.07);obstacle(p.x,p.z,.95,.95,1.38)
   }
   outer(sign('SERVIÇO  /  01','#ffbe48','#24202e'),3.65,2.74,-.21,3.26,.83,.09)
   for(const x of [-1.5,1.5])outer(0xff9b25,3.65+x,.13,-3.38,.09,.02,5.6)
  }
  if(s.id==='mercado'){
   for(const u of [-4,4])for(const d of [2.6,6.43]){
    block(wood,u,1.32,d+.37,2.68,2.2,.1,true)
    for(let j=0;j<4;j++){
     block(cream,u,.36+j*.52,d,2.7,.07,.79,true)
     for(let i=-4;i<=4;i++){
      const c=[accent,0xee5226,0xffb336,0x68374f,cream][(i+j+4)%5]
      block(c,u+i*.28,.59+j*.52,d,.235,.37,.44)
      block(cream,u+i*.28,.62+j*.52,d-.23,.208,.085,.018)
     }
    }
   }
  }
  if(s.id==='guia'){
   block(ink,3.98,1.81,3,2.88,2.86,.15,true)
   block(sign('ORLA  /  GUIA','#ffd882','#1e555d'),3.98,2.84,2.9,2.69,.66,.045)
   block(0x6cafa4,3.98,1.54,2.9,2.67,1.85,.045)
   for(const k of [0,1,2])block(cream,3.25+k*.8,1.52,2.86,.087,1.69,.027)
   for(const k of [0,1,2])block(cream,4,1+k*.51,2.85,2.42,.094,.032)
   round(ink,-4,.63,3.73,1.1,.82)
   for(let j=0;j<7;j++)round(j%2?cream:0xe14c21,-4,1.18+j*.257,3.73,.48-j*.039,.26)
   round(bulb,-4,3.02,3.73,.31,.36)
   const p=at(s,-4,3.73);obstacle(p.x,p.z,2.2,2.2,3.27)
  }
  if(s.id==='aurora'){
   for(const u of [-4,4]){
    block(ink,u,1.26,6,2.5,2.07,1.5,true)
    block(0xeb6422,u,1.38,5.21,2.2,.83,.09)
    block(wood,u,1.01,5.14,2.3,.09,.24)
    block(wood,u,.63,2.44,1.43,.82,1.04,true)
    block(accent,u,.67,1.33,.66,.12,.57,true)
    block(accent,u,.99,1.03,.66,.66,.09,true)
    round(cream,u,1.07,2.44,.29,.04)
   }
   for(let i=-2;i<=2;i++){
    block(wood,i*.54-.5,1.42,5.41,.52,.18,.61)
    for(const k of [-1,1])round(0xffb452,i*.54-.5+k*.11,1.56,5.42,.125,.18)
   }
   block(glass,-.5,1.68,5,2.87,.66,.04)
  }
  if(s.id==='linha'){
   for(const u of [-4,4]){
    block(ink,u,1.72,5.6,2.42,2.94,.25,true)
    block(0x9cd3e1,u,1.83,5.44,2.15,2.24,.08)
    for(const k of [-1,1])block(bulb,u+k*.97,1.81,5.36,.06,2.12,.04)
    round(ink,u,.46,3.52,.46,.46)
    block(accent,u,.8,3.52,.94,.26,.87,true)
    block(accent,u,1.24,3.1,.94,.8,.17,true)
    for(const k of [-1,1])block(wood,u+k*.5,1,3.52,.14,.11,.84)
    for(let k=0;k<9;k++)round([cream,0xd63729,0x165894][k%3],u,1.61+k*.14,.43,.133,.14)
   }
  }
  if(s.id==='porto'){
   for(const a of [-1,1]){
    block(wood,a*4,.71,3.6,2.5,.97,2.14,true)
    block(0xcaf2ff,a*4,1.22,3.6,2.42,.17,2.02)
    for(let j=-2;j<=2;j++){
     const u=a*4+j*.42
     block(j%2?green:0x4d7494,u,1.39,3.58,.29,.18,1.24)
     block(ink,u,1.49,3.1,.09,.04,.095)
     block(0xe69932,u,1.39,4.27,.4,.15,.18)
    }
   }
  }
  if(s.id==='pousada'){
   for(const u of [-4,4]){
    block(accent,u,.54,3.7,2.38,.63,1.1,true)
    block(cream,u,1.1,4.18,2.4,.74,.22,true)
    block(0xffc142,u-.65,1,3.82,.56,.5,.35)
    block(ink,u,2.15,6,2.7,2.88,.17,true)
    for(let j=0;j<4;j++)for(let k=0;k<3;k++)round(tile,u-.82+j*.52,1.3+k*.55,5.84,.09,.27)
   }
  }
  if(['horizonte','aquario','galeria','artesanato'].includes(s.id)){
   exhibitions.forEach(({u,d},j)=>{
    const c=[0xff9e42,0xf15259,0x36c6c5][j]
    block(ink,u,.67,d,2.35,.91,1.08,true)
    block(cream,u,1.16,d,2.44,.1,1.13)
    if(s.id==='aquario'){
     block(0x076a88,u,1.97,d+.42,2.33,1.6,.15,true)
     block(glass,u,1.97,d-.49,2.33,1.6,.08,true)
     block(accent,u,2.81,d,2.44,.11,1.14)
     for(let k=-3;k<=3;k++)round(green,u+k*.31,1.39,d+.19,.065,.4+(k%3)*.11)
     if(!survey){
      const school=new T.Group(),p=at(s,u,d)
      for(let k=0;k<3;k++){
       box(school,mat(c),k*.39-.4,k%2*.33,0,.27,.14,.09)
       box(school,mat(cream),k*.39-.57,k%2*.33,0,.09,.19,.07)
      }
      batch(school);school.position.set(p.x,1.76,p.z)
      root.add(school);fish.push(school)
     }
    }else if(s.id==='horizonte'){
     block(wood,u,2,d+.42,2.33,1.76,.14,true)
     for(let k=0;k<3;k++){
      block(tile,u,1.19+.54*k,d,2.33,.067,1,true)
      for(let i=-5;i<=5;i++)block([c,accent,green,cream][(i+k+5)%4],u+i*.189,1.45+.54*k,d,.16,.45,.38)
     }
    }else if(s.id==='galeria'){
     block(ink,u,2.13,d,2.39,1.95,.15,true)
     block(accent,u,2.13,d-.1,2.22,1.74,.07)
     for(let k=0;k<7;k++)block(k%2?cream:c,u-.89+k*.29,1.94+.4*Math.sin(k+j),d-.18,.2,1,.04)
     round(c,u,1.56,d-.38,.19,.71)
    }else for(let i=0;i<=4;i++){
     round(i%2?cream:c,u-.79+i*.39,1.44,d,.18,.52)
     round(c,u-.79+i*.39,1.77,d,.105,.22)
    }
   })
  }
  if(s.id==='voltagem'){
   for(const a of [-1,1])for(let i=-1;i<=1;i++){
    const u=a*4+i*1.18
    block(ink,u,1.44,3.85,1.13,2.4,1.21,true)
    block(i?accent:green,u,1.9,3.21,1,.75,.09)
    block(bulb,u,2.47,3.19,1,.13,.12)
    block(accent,u,1.33,3,1.13,.24,.49,true)
    round(0xf35131,u-.27,1.54,2.96,.076,.19)
    for(let j=-2;j<=2;j++)block(cream,u+.15*j,1.95+Math.sin(i+j)*.2,3.14,.11,.09,.07)
   }
  }
  if(s.id==='cinema'){
   for(const u of [-4,4]){
    block(ink,u,2.03,6.3,3.34,2.79,.22,true)
    block(cream,u,2.14,6.16,3.09,1.72,.09)
    for(const d of [1.33,3.4])for(let k=-1;k<=1;k++){
     block(accent,u+k,.665,d,.91,.12,.61,true)
     block(accent,u+k,1.04,d-.33,.91,.82,.1,true)
    }
   }
  }
  if(s.id==='mare'){
   for(const a of [-1,1]){
    round(cream,a*.81,1.4,5.51,.31,.06)
    round(0xffa341,a*.81,1.49,5.51,.18,.13)
   }
  }
  if(s.id==='oca'||s.id==='mare'){
  // Máquina de café, xícaras e mesas do Café Oca e do restaurante.
  block(accent,-1.63,1.64,5.57,1.04,.61,.56)
  block(ink,-1.63,1.56,5.27,.89,.34,.07)
  for(let k=0;k<4;k++){
   round(cream,-2+k*.24,2.05,5.55,.094,.2)
   round(wood,-2+k*.24,2.155,5.55,.072,.012)
  }
  for(const u of [-4,4])for(const d of [2.4,6.4]){
   round(ink,u,.59,d,.096,.74);round(wood,u,1,d,.69,.105)
   const p=at(s,u,d);obstacle(p.x,p.z,1.3,1.3,1.06)
   round(cream,u,1.16,d,.083,.22)
   for(const a of [-1,1]){
    block(accent,u,.665,d+a*1.07,.66,.12,.57,true)
    block(accent,u,.99,d+a*1.35,.66,.66,.091,true)
    for(const k of [-1,1])block(ink,u+k*.245,.41,d+a*1.07,.064,.42,.46)
   }
  }
  }
  }
  // Registra as colisões uma vez. Nas lojas novas, os móveis só ganham malha quando alguém se aproxima.
  survey=id>=6
  furnish()
  registered=true
  if(!survey){batch(g);root.add(g)}
  inside.push((distance,range,time)=>{
   const visible=distance<range
   if(visible&&!g.parent){
    survey=false;furnish();batch(g);root.add(g)
   }
   g.visible=visible
   for(const [i,school] of fish.entries()){
    school.visible=distance<19
    if(school.visible)school.position.x=s.x+exhibitions[i].u+.43*Math.sin(time*1.3+i)
   }
   if(id>=6&&g.parent&&distance>range+64){
    for(const m of g.children as T.InstancedMesh[]){
     m.dispose()
     if(m.material.userData.palette||m.material.map){m.material.map?.dispose();m.material.dispose()}
    }
    for(const school of fish){
     school.traverse((m:any)=>{if(m.isInstancedMesh){m.dispose();m.material.dispose()}})
     school.removeFromParent()
    }
    fish.length=0;g.clear();g.removeFromParent()
   }
  })
 })
 batch(facade,true)
 const updateFacade=cullCells(facade)
 return (p,level,time)=>{
  updateFacade(p,level)
  inside.forEach((show,i)=>show(Math.hypot(p.x-places[i].x,p.z-places[i].z),[31,45,62][level],time))
 }
}
