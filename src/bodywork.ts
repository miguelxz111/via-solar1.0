import type {Tune} from './tuning'
import {box,mesh,V,sign} from './util'
import * as T from 'three'

// As seções da carroceria seguem o eixo comprido do carro. Os eixos das rodas ficam em ±1,43
// antes do ajuste da distância entre eixos. Cabine e para-lamas partem da mesma linha lateral.
const gt={
 nose:.68,deck:.93,waist:.89,flare:.09,rocker:.144,arch:.416,
 screen:-.90,pillar:-.16,crown:1.37,roof:.60,hatch:1.84,roofWidth:.68
}
const profiles=[
 gt,
 // Vértice RS
 {nose:.54,deck:.88,waist:.835,flare:.113,rocker:.114,arch:.405,
  screen:-1.27,pillar:-.33,crown:1.21,roof:.32,hatch:1.37,roofWidth:.626},
 // Brisa XR
 {nose:.753,deck:.95,waist:.922,flare:.044,rocker:.177,arch:.426,
  screen:-1.16,pillar:-.495,crown:1.539,roof:1.42,hatch:2.095,roofWidth:.745},
 // Vulcano V8
 {nose:.845,deck:1.012,waist:.969,flare:.083,rocker:.16,arch:.426,
  screen:-.698,pillar:-.074,crown:1.417,roof:.857,hatch:1.58,roofWidth:.704},
 // Atlas R
 {nose:.786,deck:.99,waist:.957,flare:.124,rocker:.234,arch:.461,
  screen:-1.065,pillar:-.446,crown:1.574,roof:1.029,hatch:1.82,roofWidth:.739},
 // Eclipse S
 {nose:.609,deck:.896,waist:.855,flare:.057,rocker:.136,arch:.412,
  screen:-1.19,pillar:-.278,crown:1.321,roof:.543,hatch:2.013,roofWidth:.661}
]
export const rimScale=[1,1.06,.89,1,.82,1.04]
export const exhaustOffset=(id:number)=>id===2?.698:.603
export function seatHeight(id:number){return [.355,.267,.469,.394,.49,.32][id]}
export function roofHeight(id:number){return profiles[id].crown}

type Point=[number,number,number]
export function bodywork(id:number,body:T.Group,materials,compact=false,opening=false,tune?:Tune){
 const {red,glass,trim,chrome,rear,reverse,white,rubber}=materials
 const shape=profiles[id]
 const {nose,deck,waist,flare,rocker,arch,screen,pillar,crown,roof,hatch,roofWidth}=shape
 const doors:T.Group[]=[]
 let panelRoot=body
 function skin(mat:T.Material,rows:Point[][]){
  const xyz:number[]=[],index:number[]=[]
  const n=rows[0].length
  for(const row of rows)for(let j=0;j<n;j++){
   const i=xyz.length/3
   xyz.push(...row[j])
   if(j&&i>=n)index.push(i-n-1,i-1,i,i-n-1,i,i-n)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setIndex(index);geo.computeVertexNormals()
  mesh(panelRoot,geo,mat)
 }
 function bar(mat,a:Point,b:Point,w:number,h=w){
  const from=V(...a),to=V(...b),mid=from.clone().lerp(to,.5)
  box(panelRoot,mat,mid.x,mid.y,mid.z,w,h,from.distanceTo(to)+.005).lookAt(to)
 }
 const segments=compact?8:20
 const stations=compact?[-2.3,-2.145,-1.94,-.63,.54,1.94,2.145,2.3]:[-2.3,-2.23,-2.11,-2,-1.935,-.92,-.71,-.45,-.12,.24,.59,.85,.94,1.935,2,2.11,2.23,2.3]
 for(const axle of [-1.43,1.43]){
  stations.push(axle-arch-.007,axle+arch+.007)
  for(let i=0;i<=segments;i++)stations.push(axle+arch*Math.cos(i*Math.PI/segments))
 }
 stations.sort((a,b)=>a-b)
 const width=(z:number)=>.949+flare*Math.exp(-5*(Math.abs(z)-1.43)**2)-.08*Math.max(0,Math.abs(z)-1.9)
 const waistAt=(z:number)=>waist+(nose-waist)*Math.max(0,(-z-1.22)/1.08)**1.55+(deck-waist)*Math.max(0,(z-.85)/1.45)
 const depth=(z:number,x:number)=>z-Math.sign(z)*Math.max(0,(Math.abs(z)-1.92)/.38)**2*(.055*x*x+.134*x**6)
 for(const s of [-1,1]){
  const side=(z:number,x:number,y:number):Point=>[s*x,y,depth(z,x)]
  const door=new T.Group(),hinge=-.71,end=.59
  const sections=stations.map((z):Point[]=>{
   const d=Math.abs(Math.abs(z)-1.43)
   const low=d<=arch+.00001?.36+Math.sqrt(Math.max(0,arch*arch-d*d)):rocker
   const w=width(z),f=Math.exp(-5*d*d),y=waistAt(z)
   const high=y+.075*f
   const p=(x:number,h:number)=>side(z,x,h)
   if(compact)return [p(w-.02,low),p(w,high-.065),p(w-.054,high),p(.65,y),p(0,y+.022)]
   return [p(w-.118,low),p(w-.024,low),p(w-.013,low+.018),
    p(w-.029,low+(high-low)*.34),p(w-.014,low+(high-low)*.69),
    p(w,high-.061),p(w-.003,high-.032),p(w-.026,high-.007),
    p(w-.061,high+.006),p(w-.143,high+.014),p(.71,y+.017*f),
    p(.56,y-.021*f),p(.48,y-.006*f),p(.39,y+.016),p(0,y+.022)]
  })
  if(!opening)skin(red,sections)
  else{
   const i=stations.indexOf(hinge),j=stations.indexOf(end)
   skin(red,sections.slice(0,i+1));skin(red,sections.slice(j))
   panelRoot=door
   skin(red,sections.slice(i,j+1).map(row=>row.slice(0,10)))
   box(door,trim,s*.85,(waist+rocker)/2,-.06,.105,waist-rocker-.03,1.27)
   box(door,rubber,s*.792,.56,-.08,.065,.057,.72)
   panelRoot=body
  }
  if(!compact||id===4)for(const z of [-1.43,1.43]){
   const ring:Point[][]=[]
   const steps=compact?8:24
   for(let i=0;i<=steps;i++){
    const a=Math.PI*i/steps
    ring.push([-.005,.012,.037].map((r,j)=>{
     const q=z+(arch+r)*Math.cos(a)
     return side(q,width(q)+(j===1?.004:-.012),.36+(arch+r)*Math.sin(a))
    }))
   }
   skin(id===4?trim:red,ring)
   if(!compact)skin(rubber,ring.map(([p])=>[p,[s*.68,p[1],p[2]]]))
  }
  const rockerLine=[-.98,-.73,.2,.79,.98]
  skin(trim,rockerLine.map(z=>[[s*.85,rocker,z],[s*(width(z)+.009),rocker-.012,z],[s*(width(z)-.014),rocker+.069,z]]))
  if(!compact)for(const z of [Math.max(-.934,screen+.08),.78]){
   const x=width(z)
   bar(trim,[s*(x-.009),rocker+.065,z*.94],[s*(x-.019),.49,z],.009)
   bar(trim,[s*(x-.019),.49,z],[s*(x+.004),waist-.05,z],.009)
  }
  if(opening)panelRoot=door
  box(panelRoot,trim,s*(width(.57)-.006),waist-.105,.57,.02,.03,.18)
  box(panelRoot,chrome,s*width(.57),waist-.1,.57,.015,.012,.15)

  panelRoot=body
  // Contorno dos vidros, da base da janela até a coluna traseira.
  const roofline=[
   [screen,.859,waist+.004],[screen+(pillar-screen)*.48,.782,waist+(crown-waist)*.55],
   [pillar,.714,crown-.073],[pillar+.11,roofWidth,crown-.033],
   [(pillar+roof)/2,roofWidth-.01,crown-.011],[roof-.06,roofWidth,crown-.025],
   [roof+.045,roofWidth+.026,crown-.059],[(roof+hatch)*.5,.783,waist+(crown-waist)*.5],
   [hatch,.85,waistAt(hatch)+.008]]
  const edge=roofline.map(([z,x,y]):Point=>[s*x,y,z])
  const pane=(a:number,b:number,material)=>{
   skin(material,edge.slice(a,b+1).map(([x,y,z])=>[[x,y,z],[x*.91,y+.019,z],[x*.63,y+.036,z],[0,y+.046,z]]))
  }
  pane(0,2,glass);pane(2,6,id===5?glass:red);pane(6,8,glass)
  const windowRows=edge.map(([x,y,z]):Point[]=>[[s*.872,waistAt(z),z],[x,y,z]])
  if(!opening)skin(glass,windowRows)
  else{
   for(const cut of [hinge,end]){
    const i=windowRows.findIndex(r=>r[0][2]>cut)
    if(i<1)continue
    const a=windowRows[i-1][1],b=windowRows[i][1],t=(cut-a[2])/(b[2]-a[2])
    windowRows.splice(i,0,[[s*.872,waist,cut],[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,cut]])
   }
   for(let i=1;i<windowRows.length;i++){
    const z=(windowRows[i-1][0][2]+windowRows[i][0][2])*.5
    panelRoot=z>=hinge&&z<=end?door:body
    skin(glass,windowRows.slice(i-1,i+1))
   }
   panelRoot=body
  }
  // As colunas acompanham a borda do vidro para fechar a junção.
  skin(red,edge.map(([x,y,z],i)=>{
   const w=i>=6?.08:.032
   return [[x-s*w,y+w*.36,z],[x,y+.018,z],[x+s*.022,y+.004,z],[x+s*.026,y-w*.86,z]]
  }))
  if(opening)panelRoot=door
  bar(trim,[s*.879,waist+.008,opening?hinge:screen],[s*.871,waist+.008,opening?end:Math.min(hatch,1.28)],.032)
  const post=id===1?.24:.48
  bar(trim,[s*.876,waist,post],[s*roofWidth,crown-.025,post-.06],.054)
  panelRoot=body
  if(id===2||id===4)bar(trim,[s*.876,waist,.99],[s*roofWidth,crown-.025,.95],.042)
  if(id===1){
   skin(trim,[[[s*.974,.325,.58],[s*.982,.722,.72]],[[s*1.02,.302,.95],[s*1.028,.784,.95]]])
   bar(red,[s*.984,.28,.53],[s*1.044,.716,.945],.047,.078)
   for(let j=0;j<5;j++)box(body,trim,s*.42,.897+j*.013,1.46+j*.112,.759,.029,.069)
  }
  if(id===4){
   box(body,trim,s*.54,crown+.039,.318,.057,.035,1.28)
   for(const z of [-1.43,1.43])box(body,rubber,s*.908,.206,z+.407,.229,.242,.028)
  }
  if(opening)panelRoot=door
  bar(trim,[s*.86,waist+.04,screen+.16],[s*1.05,waist+.114,screen+.24],.058)
  if(compact)continue
  const mirror=mesh(panelRoot,new T.SphereGeometry(1,14,8),red,s*1.058,waist+.136,screen+.23)
  mirror.scale.set(.146,.064,.116)
  const lens=mesh(panelRoot,new T.SphereGeometry(1,12,6),glass,s*1.058,waist+.136,screen+.296)
  lens.scale.set(.124,.05,.061)
  panelRoot=body
  if(!opening)continue
  door.position.set(s*.91,0,hinge)
  for(const m of door.children)m.position.sub(door.position)
  doors.push(door)
  box(body,rubber,s*.41,seatHeight(id)-.126,.005,.62,.12,.69)
  box(body,trim,s*.41,.67,.463,.59,.74,.13).rotation.x=.17
  box(body,rubber,s*.41,crown-.31,.5,.37,.24,.125)
 }
 // Faróis, para-choques e peças aerodinâmicas acompanham a curvatura da frente e da traseira.
 function panel(mat,face:number,from:number,to:number,bottom:number,top:number,offset:number,rise=0,taper=0){
  const rows:Point[][]=[]
  const steps=compact?Math.ceil(Math.abs(to-from)*5):12
  for(let i=0;i<=steps;i++){
   const t=i/steps,x=from+(to-from)*t,z=depth(face*2.3,x)+face*offset
   rows.push([[x,bottom+t*rise,z],[x,top+t*(rise+taper),z]])
  }
  skin(mat,rows)
 }
 for(const f of [-1,1]){
  const h=f<0?nose:deck
  const w=width(2.3)
  const rows:Point[][]=[]
  const steps=compact?7:16
  for(let i=-steps;i<=steps;i++){
   const x=w*i/steps,z=depth(2.3,x),top=h+.017*(1-(x/w)**2)
   rows.push([[x*.945,rocker,f*(z-.06)],[x*.978,rocker+.075,f*z],
    [x,.38,f*(z+.009)],[x,top-.072,f*z],[x,top-.016,f*(z-.004)],[x*.985,top,f*(z-.028)],[x*.964,top,f*(z-.103)]])
  }
  skin(red,rows)
  panel(trim,f,-.902,.902,rocker-.009,rocker+.049,.007)
 }
 panel(trim,1,-.916,.916,deck-.327,deck-.098,.012)
 panel(rubber,1,-.874,.874,rocker+.02,.371,.022)
 const grille=id===5?.274:nose-.16
 panel(trim,-1,-.55,.55,rocker+.046,grille,.024)
 for(let y=rocker+.07;y<grille-.01;y+=.055)panel(rubber,-1,-.52,.52,y,y+.012,.033)
 if(id===3||id===4){
  const w=id===3?.81:.53
  box(body,red,0,waist+.051,-1.4,w,.136,.784).rotation.x=-.073
  box(body,trim,0,waist+.05,-1.796,w*.85,.066,.04)
 }
 if(id===5){
  panel(white,-1,-.83,.83,nose-.072,nose-.049,.035)
  panel(rear,1,-.87,.87,deck-.187,deck-.164,.029)
  panel(rear,1,-.865,.865,deck-.26,deck-.25,.029)
 }
 if(tune?.kit)for(const side of [-1,1]){
  box(body,tune.kit===2?red:trim,side*.964,rocker+.042,0,.094,.105,1.96)
  box(body,trim,side*.968,rocker-.004,.03,.114,.032,1.97)
 }
 if(tune?.lip){
  box(body,trim,0,rocker+.009,-2.213,1.84,.055,.31)
  for(const s of [-1,1])box(body,trim,s*.897,rocker+.068,-2.196,.04,.14,.26)
 }
 if(tune?.diffuser){
  box(body,trim,0,rocker+.025,2.22,1.67,.06,.28)
  for(const s of [-1,1])box(body,trim,s*.789,rocker+.051,2.24,.046,.155,.27).rotation.x=-.18
 }
 if(id===1||id===4||tune?.wing){
  const y=tune?.wing?deck+(tune.wing===2?.429:.266):id===1?1.127:1.294
  for(const s of [-1,1]){
   box(body,trim,s*.562,(y+deck)/2,2.106,.048,y-deck+.047,.158)
   box(body,trim,s*.965,y,2.107,.033,.163,.372)
  }
  if(tune?.wing===2)box(body,red,0,y-.082,2.2,1.932,.026,.152).rotation.x=-.18
  box(body,id===4?red:trim,0,y,2.106,1.936,.044,.308).rotation.x=-.115
 }
 if(id===2)box(body,red,0,crown-.066,1.625,1.472,.048,.331).rotation.x=.084
 for(const s of [-1,1]){
  panel(trim,-1,s*.612,s*.886,rocker+.06,nose-.19,.02,.048,-.058)
  const sweep=[.026,.092,.042,0,-.017,.018][id]
  const lamp=nose-.06-Math.max(0,sweep-.03)
  panel(trim,-1,s*.43,s*.90,lamp-.079,lamp+.042,.016,sweep)
  panel(white,-1,s*.456,s*.892,lamp,lamp+.03,.025,sweep)
  panel(white,-1,s*.69,s*.875,lamp-.043,lamp-.026,.027,sweep*.5)
  if(id===4||id===3){
   for(const x of [.264,.456]){
    mesh(body,new T.CylinderGeometry(.086,.086,.112,compact?8:20),chrome,s*x,grille-.068,-2.309).rotation.x=Math.PI/2
    mesh(body,new T.CylinderGeometry(.072,.072,.115,compact?8:20),white,s*x,grille-.068,-2.316).rotation.x=Math.PI/2
   }
  }
  if(id===2||id===4){
   panel(trim,1,s*.728,s*.881,deck-.407,deck-.034,.018)
   panel(rear,1,s*.777,s*.854,deck-.374,deck-.055,.031)
   panel(rear,1,s*.414,s*.803,deck-.22,deck-.157,.028)
  }else if(id===3){
   for(const x of [.485,.622,.759])panel(rear,1,s*x,s*(x+.078),deck-.268,deck-.135,.033,.015)
  }else if(id!==5){
   panel(rear,1,s*.145,s*.874,deck-.185,deck-.156,.029,.038)
   panel(rear,1,s*.43,s*.86,deck-.26,deck-.229,.028,.046)
   panel(rear,1,s*.835,s*.87,deck-.216,deck-.121,.031)
  }
  panel(reverse,1,s*.51,s*.676,deck-.296,deck-.275,.031)
  if(!compact&&id!==5)for(const x of id===2?[exhaustOffset(id)]:[exhaustOffset(id),.754]){
   const z=depth(2.3,x)
   mesh(body,new T.CylinderGeometry(tune?.tips?.079:.073,.073,tune?.tips?.208:.176,20),tune?.tips===2?trim:chrome,s*x,.276,z-.033).rotation.x=Math.PI/2
   mesh(body,new T.CylinderGeometry(tune?.tips?.063:.059,.059,tune?.tips?.212:.181,20),rubber,s*x,.276,z-.03).rotation.x=Math.PI/2
  }
  bar(chrome,[0,deck-.243,2.34],[s*.067,deck-.204,2.34],.019)
 }
 if(id===0||id===3){
  panel(trim,1,-.87,.87,deck-.014,deck+.022,.021)
  panel(red,1,-.88,.88,deck+.02,deck+.043,.023)
 }
 for(let i=-2;i<=2;i++)box(body,trim,i*.185,rocker+.063,2.258,.024,.13,.198)
 box(body,trim,0,.473,2.316,.668,.18,.042)
 if(!compact)box(body,sign('VIA SOLAR','#211a27','#ffe7bb'),0,.474,2.34,.578,.133,.015)
 if(!opening)box(body,rubber,0,.355,0,1.60,.38,4.26)
 else{
  box(body,rubber,0,.2,0,1.66,.095,4.26)
  box(body,trim,0,.58,-.82,1.73,.42,.29)
  box(body,trim,0,.55,.81,1.7,.59,.48)
  mesh(body,new T.TorusGeometry(.16,.021,6,16),rubber,-.41,.72,-.46).rotation.x=-.38
 }
 return doors
}
