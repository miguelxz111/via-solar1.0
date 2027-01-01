import {clearDistrict,obstacle,sidewalk as registerSidewalk} from './district'
import {quarters,cullCells} from './quarters'
import {shops} from './shops'
import * as T from 'three'
import {box,mesh,contact,flat,standard,sign,seed,batch,mergeParts,color,texture} from './util'
import {track,avenue as route,cityLap as lap} from './road'
import {orlaClearance,orlaGreen,orlaJunction,orlaShore,orlaStreets,type OrlaAxis} from './orla'


export function city(scene,orla=false){
 const town=new T.Group(),rnd=seed(61236)
 scene.add(town)
 const concrete=standard(0xb49389),edge=standard(0xe6c4a7),carbon=standard(0x302e3a),frame=standard(0x514054)
 const walls=[0xbe7053,0xffca8c,0xfde2be,0x64939b,0xad5957,0xede1cf,0x85657a].map(c=>standard(c))
 const tint=standard(0x484056,.26,.48)
 const paint=standard(0xffedcd,.49),gold=standard(0xffb331,.51)
 for(const stripe of [paint,gold]){
  stripe.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 stripePos;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nstripePos=(instanceMatrix*vec4(position,1.)).xyz;')
   s.fragmentShader='varying vec3 stripePos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float wear=fract(sin(dot(floor(stripePos.xz*15.),vec2(12.58,49.73)))*541.);
    diffuseColor.rgb*=1.-.6*smoothstep(.81,.99,wear)*(1.-smoothstep(5.,25.,length(vViewPosition)));
   `)
  }
 }
 const neon=flat(color(0xffbc68).multiplyScalar(2.55)),lit=flat(0xffb576),pink=flat(0xff634d)
 const bark=standard(0x644037),pole=standard(0x303042,.43,.36)
 const greens=[0x2a543b,0x618442,0x87983a,0x435e32].map(x=>standard(x))
 // Materiais com o mesmo acabamento entram no mesmo lote em cada setor.
 for(const mat of [concrete,edge,carbon,frame,bark])mat.userData.palette='masonry'
 for(const mat of [neon,lit,pink])mat.userData.palette='bulbs'
 for(const wall of walls){
  wall.userData.palette='walls'
  wall.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 facade;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nfacade=(instanceMatrix*vec4(position,1.)).xyz;')
   s.fragmentShader='varying vec3 facade;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float band=fract(facade.y*.82);
    float seam=smoothstep(.94,.99,band);
    float grain=fract(sin(dot(floor(facade*32.),vec3(7.,13.,19.)))*501.);
    diffuseColor.rgb*=1.+(.056*(grain-.5)-.16*seam)*(1.-smoothstep(8.,34.,length(vViewPosition)));
   `)
  }
 }
 for(const g of greens)g.userData.palette='trees'
 const leaf=new T.DodecahedronGeometry(1,0),stem=new T.CylinderGeometry(.65,1,1,8)
 const leaves=new T.BufferGeometry(),verts:number[]=[],indices:number[]=[]
 for(let i=0;i<=13;i++){
  const t=i/13,y=1.32*Math.sin(3.45*t)-t*.78,w=.38*Math.sin(t*Math.PI)
  verts.push(-w,y-w*.68,3*t,0,y,3*t,w,y-w*.68,3*t)
  if(i)for(let j=0;j<2;j++){
   const k=i*3+j;indices.push(k-3,k-2,k,k,k-2,k+1)
  }
 }
 leaves.setAttribute('position',new T.Float32BufferAttribute(verts,3));leaves.setIndex(indices);leaves.computeVertexNormals()
 for(const g of greens){
  g.side=T.DoubleSide
  g.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 viewRay=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
    outgoingLight+=vec3(.53,.28,.036)*pow(max(0.,dot(-viewRay,normalize(vec3(.195,.196,-1.)))),6.)*(.4+.6*abs(normal.y));
    #include <opaque_fragment>`)
  }
 }
 function tree(x,z,palm=false){
  if(orla)obstacle(x,z,.48,.48)
  const h=palm?7+rnd()*4:4+rnd()*1.4
  mesh(town,stem,bark,x,h*.5,z).scale.set(.24,h,.24)
  contact(town,x,z,3.4,3.4,.201)
  if(palm){
   for(let i=0;i<11;i++){
    let m=mesh(town,leaves,greens[i%4],x,h,z)
    m.rotation.order='YXZ';m.rotation.y=i*2.4;m.rotation.x=rnd()*.78-.38
    m.scale.set(1.23,.9,.87+rnd()*.39)
   }
  }else for(let i=0;i<10;i++){
   let a=i*2.4,l=2.1*rnd(),w=1.5+rnd()*1.36
   const m=mesh(town,leaf,greens[i%4],x+Math.sin(a)*l,h+rnd()*2.5,z+Math.cos(a)*l)
   m.rotation.y=a;m.scale.set(w,w*.79,w)
  }
 }
 function lamp(x,z,a){
  if(orla)obstacle(x,z,.24,.24)
  const group=new T.Group();group.position.set(x,0,z);group.rotation.y=a;town.add(group)
  box(group,pole,0,3,0,.12,6,.12)
  if(x>0)box(group,edge,0,3.95,.38,.09,1.23,.65)
  box(group,pole,0,.55,0,.24,1.1,.24)
  box(group,pole,0,6,1,.11,.13,2.2)
  box(group,pole,0,5.96,2,.42,.18,1.1)
  box(group,neon,0,5.85,2,.37,.08,1)
 }
 if(!orla){
  // As calçadas usam a curva da pista para acompanhar a borda do asfalto.
  for(let i=0;i<lap;i+=2){
   const p=route(i),curved=!!p.k
   for(const s of [-1,1]){
    if((Math.abs(p.x)<11&&Math.abs(p.z)>80)||Math.abs(p.z)<9||Math.abs(p.x-66)<9)continue
    if(s<0&&p.x<1&&Math.abs(p.z)<47)continue
    const xx=Math.cos(p.a)*s,zz=Math.sin(p.a)*s
    const slab=(m,x,y,w,h,d)=>box(town,m,p.x+xx*x,y,p.z+zz*x,w,h,d*(curved?1-s*x/26:1)).rotation.y=-p.a
    slab(concrete,12,.078,5.9,.156,2.18)
    slab(edge,9.28,.092,.35,.185,1.98)
    if(i%4===0)slab(paint,8.69,.006,.127,.01,4.05)
    if(i%10<4)slab(paint,3.5,.005,.14,.009,2.01)
   }
  }
  for(const x of [0,132]){
   for(const z of [-10.8,10.8])for(let k=-5;k<=5;k++)box(town,paint,x+k*1.45,.016,z,.72,.01,3)
  }
  for(const s of [-1,1]){
   for(let k=-9;k<=9;k++)box(town,gold,66+s*.14,.004,k*10,.1,.008,4)
   box(town,edge,66+8.7*s,.08,52,.32,.16,85)
   box(town,edge,66+8.7*s,.08,-52,.32,.16,85)
   for(let x=12;x<=120;x+=8)box(town,gold,x,.004,s*.14,4,.008,.1)
  }
 }
 const storeNames=['A U R A','CAFÉ LUZ','MARÉ','L I N H A','O C A','MIRA','P I S T A','SOL','CINE RIO']
 const signs=storeNames.map((n,i)=>sign(n,'#fff4bf',['#a33932','#192736','#126163','#542942'][i%4],72))
 const windowTex=texture(256,256,(ctx,w,h)=>{
  const gr=ctx.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#6f4554');gr.addColorStop(.39,'#ffcd87');gr.addColorStop(1,'#f27b3d')
  ctx.fillStyle=gr;ctx.fillRect(0,0,w,h)
  for(let i=0;i<9;i++){
   ctx.fillStyle=i%2?'#704451':'#a44f34'
   ctx.fillRect(rnd()*245,135+rnd()*88,16+rnd()*23,100)
  }
  ctx.fillStyle='#523646';ctx.fillRect(0,218,w,38);ctx.fillRect(0,156,w,5);ctx.fillRect(0,0,7,h);ctx.fillRect(0,61,w,4)
  ctx.fillStyle='#ffeed4';ctx.fillRect(16,30,224,6)
 })
 const shopWindow=new T.MeshBasicMaterial({map:windowTex})
 function shop(x,z,yaw,width,id,cinema=false){
  const g=new T.Group();town.add(g);g.position.set(x,0,z);g.rotation.y=yaw
  if(orla)obstacle(x-4*Math.sin(yaw),z-4*Math.cos(yaw),Math.abs(Math.sin(yaw))>.5?8.5:width,Math.abs(Math.sin(yaw))>.5?width:8.5)
  const b=(mat,x,y,z,w,h,d)=>box(g,mat,x,y,z,w,h,d)
  const floors=cinema?2:Math.floor(rnd()*3),height=4.8+floors*3
  const face=walls[Math.floor(rnd()*walls.length)]
  b(face,0,height/2,-4,width,height,8)
  b(edge,0,height,-4,width+.24,.25,8.4)
  b(carbon,0,1.89,.064,width-.45,3.56,.13)
  for(let i=-2;i<=2;i++){
   let u=i*(width-.74)/5,w=(width-.74)/5-.105
   b(i===0||id%4===1&&i===-2?tint:shopWindow,u,1.85,.15,w,3,.101)
   b(frame,u,2.84,.231,w,.076,.09)
   if(!i)b(neon,u+.43,1.42,.25,.047,.59,.07)
  }
  for(const s of [-1,1])b(edge,s*(width/2-.21),1.93,.15,.37,3.85,.56)
  for(let j=0;j<floors;j++)for(let i=0;i<4;i++){
   const u=(i-1.5)*width/4,y=6.05+j*3,w=width*.17
   b(rnd()<.26?lit:tint,u,y,.046,w,1.85,.134)
   b(frame,u,y,.135,.064,1.85,.084)
   b(edge,u,y-.94,.17,w+.26,.16,.36)
  }
  b(signs[id%8],0,4.07,.16,Math.min(5.6,width-.5),1.03,.16)
  if(cinema){
   b(signs[8],0,6.1,.49,width-.35,2.65,.8)
   for(let k=0;k<5;k++){
    b(frame,width*.5+.05,3.7,-.85-k*1.55,.2,7.2,.34)
    b(neon,width*.5+.16,3.7,-.85-k*1.55,.04,6.6,.086)
   }
   for(let y of [4.79,7.49])b(neon,0,y,.8,width,.12,.17)
   for(let s of [-1,1])for(let j=0;j<3;j++)b(pink,s*(width*.47-j*.28),5,.69,.12,9,.2)
  }
  const awning=[walls[4],carbon,walls[3]][id%3]
  for(let j=0;j<13;j++){
   const mat=id%2&&j%2?edge:awning
   b(mat,(j-6)*width/13,3.39,.75,width/13,.14,1.44).rotation.x=id%2?.18:.07
   b(mat,(j-6)*width/13,3.19,1.443,width/13,.26,.079)
  }
  b(neon,0,3.12,.72,width-.62,.062,.07)
  contact(g,0,.75,width*1.55,3.4,.19)
 }
 if(orla){
  clearDistrict()
  function pave(x:number,z:number,w:number,d:number,h:number,a=0,material=concrete){
   box(town,material,x,h/2,z,w,h,d).rotation.y=-a
   registerSidewalk(x,z,w,d,h,a)
  }
  const junctions=[[-55,0],[-30,0],[46,0],[122,0],[46,-86],[46,86],[-65,0]]
  for(const road of orlaStreets){
   for(let d=1;d<road.length;d+=2){
    const p=road.point(d)
    if(junctions.some(([x,z])=>Math.hypot(p.x-x,p.z-z)<11))continue
    for(const side of [-1,1]){
     const curb=road.point(d,(road.width+.22)*side)
     if(orlaClearance(curb.x,curb.z)>.15)continue
     const sidewalk=road.point(d,(road.width+1.65)*side)
     pave(sidewalk.x,sidewalk.z,2.85,2.23*(1-side*sidewalk.k*(road.width+1.65)),.142,p.a)
     pave(curb.x,curb.z,.27,2.18*(1-side*curb.k*road.width),.166,p.a,edge)
    }
    if(road.width>=8&&d%10<2)box(town,gold,p.x,.015,p.z,.13,.015,3.2).rotation.y=-p.a
   }
  }
  // Fachadas voltadas para a rua. O estacionamento e a orla do mar ficam livres.
  let id=0
  for(const x of [-30,46,122])for(const side of [-1,1]){
   for(const z of [-57,-44,-31,-18,19,32,45,58]){
    if(x===-30&&side<0)continue
    shop(x+side*14.2,z,-side*Math.PI/2,12.1,id++,x===122&&side<0&&z===19)
    if(id%3===0)lamp(x+side*10.6,z,-side*Math.PI/2)
   }
  }
  for(const z of [-86,0,86])for(const side of [-1,1]){
   for(const x of [-8,5,18,74,87,100]){
    shop(x,z+side*14.5,side<0?0:Math.PI,12.05,id++)
    if((id+side)%3===0)tree(x+5.6,z+side*11.1,true)
   }
  }
  for(const z of [-72,-50,-28,18,57,77]){
   lamp(-41.3,z,Math.PI/2)
   if(z<0||z>50)tree(-45,z,true)
  }
  for(const z of [-79,-60,-40,-20,0,20,42,64]){
   tree(-106,z,true)
  }
  const rail=standard(0x48434e,.46,.31)
  for(let z=-101;z<=100;z+=4){
   box(town,rail,-109.3,.62,z,.15,1.1,.15)
   box(town,rail,-109.3,1.06,z,.14,.1,4.05)
   box(town,rail,-109.3,.58,z,.14,.08,4.05)
  }
  mesh(town,new T.CylinderGeometry(9.55,9.55,.24,40),concrete,-81,.13,0)
  mesh(town,new T.CylinderGeometry(8.8,8.8,.26,40),greens[1],-81,.22,0)
  tree(-81,0,true);tree(-85,2,true);tree(-78,-3,true)
  lamp(-72.5,2,Math.PI/2)
  const tile=standard(0x287872,.63),coral=standard(0xbd5238,.62),linen=standard(0xffd59a,.72)
  for(const m of [tile,coral,linen])m.userData.palette='orla-plaza'
  const shrub=new T.DodecahedronGeometry(1,0)
  const garden=seed(1009)
  function planter(x:number,z:number,length:number){
   obstacle(x,z,1.55,length,1.34)
   box(town,tile,x,.28,z,1.46,.56,length)
   box(town,linen,x,.56,z,1.55,.12,length+.08)
   box(town,greens[0],x,.62,z,1.31,.12,length-.18)
   for(let d=-length/2+.48;d<length/2-.3;d+=.94){
    const plant=mesh(town,shrub,greens[2],x+(garden()-.5)*.49,.85,z+d)
    plant.scale.set(.37,.36+garden()*.34,.47)
    mesh(town,shrub,coral,x+.18,1.21,z+d+.18).scale.set(.15,.12,.16)
   }
  }
  for(const z of [21,36,60,76])planter(-101,z,5)
  planter(-64.5,10,4)
  planter(-46.1,11,3.5)
  tree(-64.6,13,true)
  // Pórtico da saída do estacionamento, com pilares fora da faixa.
  for(const x of [-61.4,-48.6]){
   for(const z of [8.6,13.3]){
    obstacle(x,z,.55,.55)
    box(town,tile,x,3.51,z,.32,7.02,.32)
    box(town,linen,x,.29,z,.56,.58,.56)
   }
   box(town,tile,x,7,10.95,.31,.39,5.65)
  }
  for(let i=0;i<7;i++){
   const z=8.15+i*.87
   box(town,i%2?coral:linen,-55,7.2,z,13.42,.18,.38)
  }
  box(town,tile,-55,7.58,13.48,13.45,.88,.28)
  box(town,sign('ORLA SOLAR','#fff0bd','#145758',92),-55,7.58,13.65,7.4,.83,.08)
  for(const side of [-1,1]){
   const x=-58+side*16.7
   pave(x,33,1.5,29,.156)
   for(let z=21;z<47;z+=3.1)box(town,paint,x-side*2.9,.013,z,5.2,.015,.1)
  }
  pave(-58,49,29,1,.205)
  pave(-67,16,10,1,.18)
  pave(-46.4,16,5.3,1,.18)
  // O farol serve de referência já na saída do estacionamento, do outro lado da rotatória.
  const redBand=standard(0xeb4529),ivory=standard(0xffecd3)
  const lighthouseX=-104,lighthouseZ=-48
  const lighthouse=new T.Group()
  mesh(lighthouse,new T.CylinderGeometry(5.6,6.6,1.2,24),concrete,0,.6,0)
  for(let i=0;i<6;i++){
   mesh(lighthouse,new T.CylinderGeometry(3.9-(i+1)*.34,3.9-i*.34,4.6,24),i%2?ivory:redBand,0,i*4.6+3.5,0)
  }
  mesh(lighthouse,new T.CylinderGeometry(3.2,2.64,.7,24),carbon,0,29,0)
  mesh(lighthouse,new T.CylinderGeometry(2.2,2.2,2.6,16),flat(0xffce7a),0,30.6,0)
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4
   box(lighthouse,carbon,2.23*Math.cos(a),30.65,2.23*Math.sin(a),.14,2.9,.14)
  }
  mesh(lighthouse,new T.ConeGeometry(3.37,2.8,24),redBand,0,33.16,0)
  mergeParts(lighthouse)
  lighthouse.position.set(lighthouseX,0,lighthouseZ)
  box(town,sign('←  FAROL','#ffde86','#132836',88),-48,3.35,-12.5,7,1.2,.14)
  const welcome=sign('ORLA SOLAR','#ffedcd','#343044',80)
  box(town,welcome,-55,3.35,73,11,2.7,.15)
  for(const x of [-58.6,-51.4]){
   box(town,pole,x,1.6,73,.19,3.2,.19)
   obstacle(x,73,.19,.19);obstacle(x+7,-12.5,.19,.19)
   box(town,pole,x+7,1.5,-12.5,.19,3,.19)
  }
  tree(-68,52,true);tree(-45,53,true)
  lamp(-74.8,18,Math.PI/2);lamp(-41.3,45,-Math.PI/2)

  const parkingSign=sign('GARAGEM   /   01','#ffe9c3','#243543',73)
  box(town,parkingSign,-68,2.5,14,7,1.45,.18).rotation.y=Math.PI
  box(town,pole,-68,1.1,14,.18,2.2,.18)
  box(town,sign('TREINO   ↻','#ffe9c3','#243543',90),-76,2,0,5,1.2,.16).rotation.y=Math.PI/2
  box(town,pole,-76,1,0,.17,2,.17)
  const signals=new T.Group()
  scene.add(signals)
  const red=flat(0x201418),green=flat(0x15201b),redSide=red.clone(),greenSide=green.clone()
  const {x,z,stopLine}=orlaJunction
  for(const side of [-1,1])for(const transverse of [false,true]){
   const group=new T.Group()
   group.position.set(x+side*(transverse?stopLine+1:9.6),0,z+side*(transverse?-9.6:stopLine+1))
   group.rotation.y=transverse?side*Math.PI/2:side<0?Math.PI:0
   signals.add(group)
   box(group,pole,0,2.2,0,.17,4.4,.17)
   box(group,carbon,0,4.25,0,.55,1.24,.34)
   box(group,transverse?redSide:red,0,4.57,.187,.3,.27,.035)
   box(group,transverse?greenSide:green,0,3.97,.187,.3,.27,.035)
   for(let i=-4;i<=4;i++){
    const a=i*1.5,b=side*(stopLine-1.4)
    box(town,paint,x+(transverse?b:a),.017,z+(transverse?a:b),transverse?2.1:.7,.015,transverse?.7:2.1)
   }
   const stop=side*(stopLine+.95)
   box(town,paint,x+(transverse?stop:side*3.9),.017,z+(transverse?-side*3.9:stop),transverse?.22:6.9,.015,transverse?6.9:.22)
  }
  for(const [x,z] of [[-76,0],[-68,14],[33,9.6],[59,-9.6],[36.4,-13],[55.6,13]])obstacle(x,z,.24,.24)
  pave(-68.5,52.5,57,3.9,.11)
  box(town,concrete,-80,.055,-33,36,.11,6)
  box(town,concrete,-99,.045,43,5,.09,21)
  box(town,concrete,-99,.044,-29,4,.088,9)
  box(town,concrete,-56,.047,-13.8,13,.094,6)
  box(town,concrete,-68.5,.041,50.07,57,.064,1.22).rotation.x=-.065
  for(const z of [-25,29,51]){
   box(town,tile,-102,.47,z,.6,.15,2.85)
   box(town,tile,-102.28,.82,z,.13,.8,2.85)
   for(const a of [-1,1])box(town,carbon,-102,.21,z+a,.42,.42,.1)
   obstacle(-102,z,.78,2.85,1.22)
  }
  for(let i=-6;i<=6;i++)box(town,paint,-30+i*1.37,.018,36,.67,.018,2.7)
  const updateStores=shops(scene),updateQuarters=quarters(scene,tree,lamp)
  batch(town,true)
  const updateTown=cullCells(town)
  town.add(lighthouse)
  batch(signals)
  function signal(axis:OrlaAxis,time:number,r,g){
   const active=orlaGreen(axis,time)
   r.color.setHex(active?0x31181d:0xff392e).multiplyScalar(active?1:2.15)
   g.color.setHex(active?0x43ff8a:0x182922).multiplyScalar(active?2.15:1)
  }
  return {paint,gold,district:town,update(time:number,p,level){
   updateTown(p,level);updateQuarters(p,level);updateStores(p,level,time)
   signals.visible=!track.farol
   signal('north-south',time,red,green);signal('east-west',time,redSide,greenSide)
  }}
 }
 let id=0
 for(const x of [0,132])for(const s of [-1,1]){
  for(let z=-78;z<85;z+=12){
   if(Math.abs(z)<10||x===0&&(z< -57||s<0&&Math.abs(z)<55))continue
   const cinema=x===132&&z===18&&s===-1
   shop(x+s*(14.5+rnd()*1.36),z,-s*Math.PI/2,11.94,id++,cinema)
   if(rnd()<.54)tree(x+s*11.6,z+4.8,true)
  }
  for(let z=-78;z<85;z+=24)if(Math.abs(z)>10&&!(x===0&&s<0&&Math.abs(z)<50))lamp(x+10*s,z,-s*Math.PI/2)
  for(let z=-84;z<84;z+=12)if(Math.abs(z)>9)shop(66+15*s,z,-s*Math.PI/2,11.9,id++)
 }
 for(const s of [-1,1]){
  for(const x of [23,35,47,85,97,109]){
   if(s>0)shop(x,110+s*15,Math.PI,11.95,id++)
   for(const j of [-1,1])shop(x,15*j,j<0?0:Math.PI,11.95,id++)
  }
  for(let i=144;i<304;i+=5.2){
   const p=route(i),l=s*(10+rnd()*3)
   if(p.x>12&&Math.abs(p.x-66)>9)tree(p.x+Math.cos(p.a)*l,p.z+Math.sin(p.a)*l)
  }
  for(let i=485;i<lap;i+=11){
   const p=route(i)
   if(Math.abs(p.x-66)>9)tree(p.x+11*s*Math.cos(p.a),p.z+11*s*Math.sin(p.a),i%3!==0)
  }
 }
 // Guias, calçadas e faixas das ruas transversais.
 for(const s of [-1,1]){
  for(const y of [-54.5,54.5])box(town,concrete,66+11.6*s,.073,y,5.8,.146,91)
  for(const x of [33,99]){
   box(town,concrete,x,.073,11.6*s,48,.146,5.8)
   box(town,edge,x,.084,8.72*s,48,.168,.32)
  }
 }
 const arrow=sign('❯  ❯  ❯','#ffc750','#251d2a',96)
 for(let d of [302,506]){
  const p=route(d)
  const x=p.x-10*Math.cos(p.a),z=p.z-10*Math.sin(p.a)
  const board=box(town,arrow,x,1.43,z,4.7,.98,.094)
  board.rotation.y=-p.a+1.14
  box(town,pole,x,.71,z,.092,1.32,.092)
 }
 for(let i=0;i<90;i++){
  const a=i*2.4,h=4+rnd()**3*22,l=162+rnd()*45
  const x=66+Math.sin(a)*l,z=Math.cos(a)*l,w=8+rnd()*11
  if(Math.abs(x)<22||x< -65&&Math.abs(z)<75)continue
  box(town,walls[i%6],x,h/2,z,w,h,10)
  for(let y=3;y<h-1;y+=3.8)box(town,i%4?tint:lit,x,y,z,w+.08,.92,10.09)
  box(town,frame,x,h,z,w+.28,.31,10.28)
 }
 batch(town,true)
 return {paint,gold,district:town,update:undefined}
}
