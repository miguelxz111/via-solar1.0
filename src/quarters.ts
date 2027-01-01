import * as T from 'three'
import {box,mesh,standard,batch,sign} from './util'
import {benches,obstacle} from './district'

// Os objetos ficam em lotes nas coordenadas do mapa. O teste de distância é feito por setor.
export function quarters(scene,tree,lamp){
 const group=new T.Group()
 scene.add(group)
 const materials=new Map<number,T.MeshStandardMaterial>()
 function mat(c:number){
  if(!materials.has(c)){
   const m=standard(c);m.userData.palette='coast';materials.set(c,m)
  }
  return materials.get(c)!
 }
 const cream=0xffdfad,wood=0xa45431,turquoise=0x147572,stone=0xcb9977,iron=0x313141
 const slab=(c:number,x:number,y:number,z:number,w:number,h:number,d:number,solid=false)=>{
  if(solid)obstacle(x,z,w,d,y+h/2)
  return box(group,mat(c),x,y,z,w,h,d)
 }
 const leaf=new T.DodecahedronGeometry(1,0)
 function flowerBed(x:number,z:number,w=6){
  slab(turquoise,x,.34,z,w,.67,1.56,true)
  slab(cream,x,.68,z,w+.1,.13,1.68)
  for(let i=0;i<w;i++){
   mesh(group,leaf,mat(i%2?0x518737:0x426f42),x-w*.5+i+.5,.9,z).scale.set(.71,.39,.72)
   for(const k of [-1,1])mesh(group,leaf,mat(i%3?0xff7858:0xffc132),x-w*.5+i+.5+k*.18,1.2,z+k*.22).scale.set(.17,.16,.2)
  }
 }
 const cyl=new T.CylinderGeometry(1,1,1,24)
 function disc(c:number,x:number,y:number,z:number,r:number,h:number){
  mesh(group,cyl,mat(c),x,y,z).scale.set(r,h,r)
 }
 function board(label:string,x:number,z:number,a=0){
  const b=box(group,sign(label,'#fff2be','#13545a'),x,3.15,z,6.8,1.24,.16)
  b.rotation.y=a
  for(const k of [-1,1])slab(iron,x+k*2.96*Math.cos(a),1.3,z-k*2.96*Math.sin(a),.12,2.6,.12,true)
 }
 slab(stone,233,.05,-22.5,104,.1,23)
 for(let i=182;i<=284;i+=3)slab(cream,i,.104,-22.5,.06,.008,23)
 for(const z of [-13,-15,-28,-30])slab(cream,233,.11,z,104,.01,.14)
 for(const x of [190,198,214,250,266,276]){
  tree(x,-16,true);tree(x,-30,true)
  disc(turquoise,x,.24,-16,1.16,.28);obstacle(x,-16,2,2,.4)
 }
 for(const x of [186,218,246,280])lamp(x,-12,0)
 for(const b of benches){
  for(const s of [-1,1])slab(iron,b.x+s*.89,.32,b.z,.09,.44,.48)
  slab(wood,b.x,.56,b.z,2.55,.11,.58,true)
  slab(wood,b.x,.89,b.z-.27,2.55,.48,.09,true)
 }
 // Fonte da Praça das Palmeiras, com espaço para circular a pé em volta.
 for(const [y,r,h,c] of [[.25,4,.36,turquoise],[.48,3.85,.14,cream],[.56,3.62,.06,0x3fc2c7],
  [1,.46,.94,stone],[1.48,1.9,.16,turquoise],[1.59,1.76,.08,0x51b9c5],[2.08,.29,1,cream],[2.62,.8,.16,stone]]){
  disc(c,232,y,-21,r,h)
 }
 obstacle(232,-21,7.4,7.4,2.76)
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8
  disc(0x93e5e2,232+Math.sin(a)*1.83,1,-21+Math.cos(a)*1.83,.048,.91)
 }
 for(const x of [223,241]){
  flowerBed(x,-15,7);flowerBed(x,-31,7)
 }
 for(const x of [188,276]){
  flowerBed(x,-24,5)
  tree(x+4,-24,true)
 }
 for(const x of [-32,24,196,239,267])flowerBed(x,-208,5)
 board('PRAÇA DAS PALMEIRAS',181,-12,-Math.PI/2)
 board('PRAÇA   →',145,-12)
 for(let i=-5;i<=5;i++)slab(cream,264,.029,i*1.33,3,.018,.66)
 // Casas e prédios baixos, com telhado e marquise voltada para a rua.
 function house(x:number,z:number,face:number,i:number,low=false){
  const h=low?5.6:8.6+(i%3)*3
  const wall=[0xf8b777,0xbb614e,0xffdba5,0x5f9198,0xf3a584,0xd38567][i%6]
  slab(wall,x,h/2,z,13,h,10,true)
  slab(0x994633,x,h,z,13.45,.48,10.4)
  slab(cream,x,h-.33,z,13.3,.24,10.2)
  for(let j=0;j<h-2;j+=3){
   for(const a of [-4,0,4]){
    slab((i+a+j)%5?0x36455a:0xffb75f,x+a,1.77+j,z+face*5,2.36,2.04,.16)
    slab(cream,x+a,.72+j,z+face*5.14,2.63,.13,.56)
    slab(wood,x+a,1.77+j,z+face*5.11,.086,2.08,.08)
   }
  }
  slab(cream,x,3.2,z+face*5.57,12.94,.16,1.24)
  if(i%2===0)tree(x+5,z+face*7.2,low)
 }
 let k=1
 for(const [start,end,z,face] of [[185,293,-63,1],[199,294,60,-1],[183,292,-128,1],
  [184,294,-155,-1],[-49,29,-253,1],[-49,29,-137,-1],[65,104,-251,1],[66,104,-126,-1],
  [183,203,-250,1],[264,293,-250,1],[73,101,-149,-1]]){
  for(let x=start;x<=end;x+=14.6)house(x,z,face,k++,z< -100)
 }
 for(const [x,z] of [[232,-39],[232,38],[-32,-218],[-4,-218],[24,-218],[89,-218],[205,-218],[235,-218],[265,-218]])house(x,z,z>0?-1:1,k++)
 for(const [x,z] of [[186,0],[16,-180],[286,-180]]){
  for(let i=10;i<=22;i+=3)for(const s of [-1,1])slab(cream,x+s*5,.031,z+i,5,.014,.12)
 }
 for(const [x,z] of [[224,23],[271,24],[0,-201],[87,-199],[223,-199],[274,-201]]){
  for(const a of [-1,1])for(const b of [-1,1])slab(wood,x+4*a,1.72,z+2*b,.2,3.44,.2,true)
  for(let i=-5;i<=5;i++)slab(i%2?cream:turquoise,x+.85*i,3.5,z,.84,.14,5)
  for(const a of [-1,1]){
   disc(wood,x+2*a,.88,z,.87,.1);disc(iron,x+2*a,.46,z,.12,.92)
   obstacle(x+2*a,z,1.55,1.55,1)
  }
 }
 for(const x of [-48,-24,0,24,77,98,192,216,242,268,290]){
  tree(x,-192,true);lamp(x-3,-192,0)
  for(let i=-5;i<=5;i++)if(x===-24||x===216||x===98)slab(cream,x,.023,-180+i*1.33,3,.012,.66)
 }
 for(const [a,b] of [[-55,33],[59,109],[176,295]]){
  slab(stone,(a+b)/2,.009,-201.8,b-a,.018,22.35)
  for(let x=a;x<=b;x+=4)slab(cream,x,.02,-201.8,.056,.009,22.3)
  for(const z of [-194,-210])slab(turquoise,(a+b)/2,.024,z,b-a,.01,.22)
 }
 // Marina e calçadão.
 for(let z=-288;z<=-108;z+=14){
  if(Math.abs(z+180)<11)continue
  tree(-102,z,true);lamp(-88,z,Math.PI/2)
  if(z===-218||z===-148)continue
  slab(iron,-109,.57,z,.16,1.14,.16,true)
  slab(cream,-109,1.08,z,.11,.1,13.98,true)
 }
 slab(0xe5b173,-113,-.071,-190,7,.16,161)
 slab(stone,-98,.01,-195,21,.02,188)
 for(let i=0;i<74;i++)slab(i%4?wood:stone,-141.75+i*.5,.06,-180,.487,.2,8)
 for(const a of [-1,1]){
  for(let i=-141;i<-105;i+=4)slab(wood,i,.35,-180+3.89*a,.28,1.6,.28)
  slab(cream,-124,1,-180+3.89*a,36,.12,.14)
 }
 for(let i=0;i<7;i++){
  const x=-129-i%2*5,z=-254+i*20
  if(Math.abs(z+180)<10)continue
  slab(i%2?turquoise:wood,x,-.18,z,3.1,1.24,8)
  slab(cream,x,.53,z,3.24,.28,8.2)
  slab(iron,x,4,z,.12,8,.12)
  mesh(group,new T.ConeGeometry(1,1,4),mat(i%3?cream:0xe88343),x,4.23,z).scale.set(.29,7,3.12)
 }
 board('MARINA DO FAROL',-93,-188)
 board('VILA MIRANTE',177,-191)
 board('←  MARINA      VILA  →',140,-103)
 // A rampa sobe 3 m da praça até o mirante.
 slab(wood,232,1.51,-238,36,.04,Math.hypot(12,3)).rotation.x=Math.atan(.25)
 slab(stone,232,1.51,-252,36,3.02,16)
 for(const x of [216,221,226,238,243,248]){
  slab(cream,x,1.545,-238,.14,.02,Math.hypot(12,3)).rotation.x=Math.atan(.25)
  slab(cream,x,3.032,-252,.14,.02,16)
 }
 for(const x of [219,245])for(let j=0;j<5;j++){
  slab(wood,x,6.48,-257+j*2,5,.21,.78)
 }
 for(const x of [207,257]){
  tree(x,-230,true);tree(x,-240,true)
  flowerBed(x,-237)
 }
 for(const z of [-259,-257])slab(wood,232,3.035,z,35.7,.016,.32)
 for(let j=-6;j<=6;j++)slab(turquoise,232+j*2.5,3.55,-259.8,.12,1.08,.2)
 for(const x of [214,250]){
  obstacle(x,-246,.22,28,4)
  slab(cream,x,3.6,-252,.22,1.17,16)
  slab(cream,x,2.08,-238,.22,1.17,Math.hypot(12,3)).rotation.x=Math.atan(.25)
 }
 slab(cream,232,3.6,-260,36,1.17,.2,true)
 for(const x of [219,245]){
  for(let z=-256;z<-246;z+=4)slab(turquoise,x,4.65,z,.22,3.3,.22,true)
  slab(0xb84e34,x,6.25,-252,4,.28,12)
 }
 for(const x of [185,198,265,278])for(const z of [-232,-259]){
  tree(x,z);slab(0x6e8839,x,.12,z,9,.24,5,true)
 }
 batch(group,true)
 return cullCells(group)
}
export function cullCells(group:T.Group){
 const cells=group.children.map((m:T.InstancedMesh)=>{
  m.computeBoundingSphere()
  const {center,radius}=m.boundingSphere!
  return {m,x:center.x,z:center.z,radius}
 })
 let x=Infinity,z=Infinity,last=-1
 return (p,level)=>{
  if(last===level&&Math.abs(p.x-x)+Math.abs(p.z-z)<5)return
  x=p.x;z=p.z;last=level
  const range=[96,128,165][level]
  for(const cell of cells)cell.m.visible=(cell.x-x)**2+(cell.z-z)**2<(range+cell.radius)**2
 }
}
