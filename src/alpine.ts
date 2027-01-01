import * as T from 'three'
import {batch,box,contact,flat,mesh,seed,sign,standard} from './util'
import {height,route,roads,slope,widths} from './tracks'
import {lake,lookout,winterSurface} from './winter'

// Os pinheiros reaproveitam a copa facetada, com galhos escuros aparecendo sob a neve.
function spruce(layers:number,sides:number){
 const points:number[]=[],colors:number[]=[],faces:number[]=[]
 const random=seed(723),shade=new T.Color()
 function skirt(y:number,r:number,h:number,hex:number,jagged:boolean){
  const start=points.length/3
  shade.setHex(hex)
  for(let j=0;j<2;j++)for(let i=0;i<sides;i++){
   const a=i*Math.PI*2/sides+y*19
   const radius=r*(j?.08:(i%2&&jagged?.73:1))*(.95+random()*.1)
   points.push(Math.cos(a)*radius,y+j*h+(j?0:(random()-.5)*.049),Math.sin(a)*radius)
   colors.push(shade.r,shade.g,shade.b)
   const k=start+i,b=start+(i+1)%sides
   if(j)faces.push(k,k+sides,b,b,k+sides,b+sides)
  }
 }
 skirt(-.08,.025,.7,0x493836,false)
 for(let i=0;i<layers;i++){
  const t=i/layers,y=.085+t*.75,r=.208*(1-t*.8)
  skirt(y,r,.38-.14*t,0x16404b,true)
  skirt(y+.036,r*1.008,i===layers-1?1-y:.375-.095*t,i<2?0xabc4de:0xf0f8ff,true)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(faces);g.computeVertexNormals()
 return g
}

export function alpine(root,grain){
 const width=widths[3],at=(s:number,l=0)=>route(s,l,3)
 const snow=standard(0xffffff,.88)
 snow.vertexColors=true;snow.normalMap=grain
 snow.onBeforeCompile=shader=>{
  // Nos vértices, R marca neve, G gelo e B sombra. As UVs usam a posição no mapa para evitar emendas.
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
    vec2 uvSnow=vNormalMapUv;
    float dust=texture2D(normalMap,uvSnow*.045).r;
    float fine=texture2D(normalMap,uvSnow).g;
    float drift=.5+.25*sin(uvSnow.x*1.9+sin(uvSnow.y*2.7))+.25*cos(uvSnow.y*.83);
    float ice=vColor.g;
    float powder=vColor.r;
    float frost=(.15*dust+.09*drift)*(1.-ice*.69);
    vec3 white=mix(vec3(.36,.51,.72),vec3(.86,.94,1.),.4*drift+.45*dust+.15*fine);
    vec3 frozen=mix(vec3(.038,.172,.34),vec3(.20,.54,.76),frost+drift*.28);
    diffuseColor.rgb=mix(vec3(.071,.081,.108)*(.78+.43*fine),white,powder);
    diffuseColor.rgb=mix(diffuseColor.rgb,frozen,ice)*(1.-.52*vColor.b);
   `).replace('#include <roughnessmap_fragment>',`
    float roughnessFactor=mix(.74+.17*powder,.105+.24*frost,ice);
   `).replace('#include <normal_fragment_maps>',`
    vec3 baseNormal=normal;
    #include <normal_fragment_maps>
    normal=normalize(mix(baseNormal,normal,mix(.19,.035,ice)));
   `).replace('#include <opaque_fragment>',`
    float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    outgoingLight+=powder*diffuseColor.rgb*vec3(.075,.105,.14)*(.65+rim);
    float veins=1.-smoothstep(.0,.029,abs(sin(uvSnow.x*3.+uvSnow.y*.75+.27*sin(uvSnow.y*6.))));
    outgoingLight+=ice*(rim*vec3(.08,.14,.24)+veins*vec3(.09,.145,.17));
    #include <opaque_fragment>`)
 }
 const timber=standard(0x633d35),cap=standard(0xe2efff),rail=standard(0x294057,.48,.44)
 const blue=flat(0x138bef)
 const orange=standard(0xf95719,.48),light=flat(new T.Color(0xffb654).multiplyScalar(2.3))
 const fir=standard(0xffffff,.94),pine=spruce(5,14),low=spruce(3,6)
 fir.vertexColors=true;fir.side=T.DoubleSide
 const caution=sign('❄   GELO   /   100 m','#182839','#ffb634',62)
 const marker=sign('VALE   /   DO GELO','#fff5d9','#15536c',64)
 const vista=sign('MIRANTE   ↗','#fffce5','#15536c',73)
 const bends=[sign('❮   ❮   ❮','#1b2435','#ffae29',90),sign('❯   ❯   ❯','#1b2435','#ffae29',90)]
 // As placas de gelo usam a mesma leitura de piso que os pneus, nos dois sentidos da pista.
 const path=roads[3],warnings:number[][]=[]
 const frozen=path.map(p=>winterSurface(p.x,p.z).ice>.32)
 for(const side of [-1,1]){
  for(let i=0;i<path.length;i++){
   const index=(delta:number)=>(i+side*delta+path.length)%path.length
   if(frozen[i]&&!frozen[index(-1)]&&frozen[index(16)]&&!frozen[index(-95)])
    warnings.push([index(-100),side])
  }
 }
 const away=(x:number,z:number,r:number)=>{
  for(let i=0;i<path.length;i+=5)if((path[i].x-x)**2+(path[i].z-z)**2<r*r)return false
  return true
 }
 const lakeShore=new T.Group();root.add(lakeShore)
 const random=seed(9)
 box(lakeShore,cap,lake.x,-1.51,lake.z,224,2,338).castShadow=false
 for(let i=0;i<190;i++){
  const a=-1.91+random()*3.82,d=1.06+random()*.41
  const h=7+random()*18
  const x=lake.x+lake.rx*Math.cos(a)*d,z=lake.z+lake.rz*Math.sin(a)*d
  if(!away(x,z,19))continue
  mesh(lakeShore,low,fir,x,-.62,z).scale.setScalar(h)
 }
 function cabin(x:number,z:number,size:number){
  if(!away(x,z,21))return
  const lodge=new T.Group()
  lakeShore.add(lodge);lodge.position.set(x,height(x,z,3)-.42,z)
  lodge.scale.setScalar(size);lodge.rotation.y=-.72
  box(lodge,timber,0,1.85,0,7,4.5,6)
  for(const side of [-1,1]){
   box(lodge,cap,side*1.99,4.55,0,5,.32,7.8).rotation.z=-side*.51
   for(const y of [1.7,3.33])box(lodge,light,side*1.94,y,3.015,1.65,.93,.08)
   box(lodge,timber,side*1.94,2.58,3.08,.097,2.86,.13)
   box(lodge,light,side*3.503,2.2,.6,.09,1.27,1.75)
  }
  box(lodge,timber,0,4.43,0,2.32,2.32,6).rotation.z=.7854
  box(lodge,rail,2,4.78,-1,.78,3.34,.7)
  box(lodge,rail,0,1.42,3.13,1.25,2.86,.21)
 }
 cabin(23,-39,1.43);cabin(63,-459,1.48);cabin(73,-463,1)
 batch(lakeShore,true)

 function sector(n:number,span:number){
  const group=new T.Group(),rnd=seed(5087+n*11)
  const points:number[]=[],uv:number[]=[],weights:number[]=[],indices:number[]=[]
  const offsets=[-82,-47,-27,-17,-13,-11,-width,-9,-7,-4,0,4,7,9,width,11,13,17,27,47,82]
  const row=offsets.length
  for(let i=0;i<=80;i++){
   const s=(n+i/80)*span
   for(let j=0;j<row;j++){
    const side=offsets[j],extra=side>0?lookout(s)*Math.min(1,side/width):0
    const p=at(s,side+extra),bank=Math.abs(side)-width
    const shore=Math.hypot(p.x-lake.x,p.z-lake.z)<231&&side*((lake.x-p.x)*Math.cos(p.a)+(lake.z-p.z)*Math.sin(p.a))>0
    const rise=shore?-.48*Math.min(1,bank/3):Math.min(1,bank/1.54)*(.34+rnd()*.41)+Math.max(0,bank-5)*(.066+.044*Math.sin(.031*s))
    let y=height(p.x,p.z,3)
    if(bank>0)y+=rise-(bank>50?21:0)
    const {snow,ice}=winterSurface(p.x,p.z)
    points.push(p.x,y,p.z);uv.push((p.x+1800)/6000,(1650-p.z)/6000)
    weights.push(bank>0?1:snow,bank>0?0:ice,bank>=0&&bank<3?1:0)
    const k=points.length/3-1
    if(i&&j)indices.push(k-row-1,k-row,k,k-row-1,k,k-1)
   }
  }
  const road=new T.BufferGeometry()
  road.setAttribute('position',new T.Float32BufferAttribute(points,3))
  road.setAttribute('color',new T.Float32BufferAttribute(weights,3))
  road.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  road.setIndex(indices);road.computeVertexNormals()
  mesh(group,road,snow).castShadow=false
  const post=(s,l,m,y,w,h,d,turn=0)=>{
   const p=at(s,l)
   const o=box(group,m,p.x,height(p.x,p.z,3)+y,p.z,w,h,d)
   o.rotation.set(Math.atan(slope(p.x,p.z,p.a,3)),-p.a+turn,Math.atan(slope(p.x,p.z,p.a+Math.PI/2,3)),'YXZ')
  }
  for(let i=0;i<36;i++){
   const s=(n+(i+.5)/36)*span,p=at(s)
   for(const side of [-1,1]){
    const edge=side*width+(side===1?lookout(s):0)
    const shore=Math.hypot(p.x-lake.x,p.z-lake.z)<231&&side*((lake.x-p.x)*Math.cos(p.a)+(lake.z-p.z)*Math.sin(p.a))>0
    const icy=frozen[Math.floor(s)]
    if(icy&&i%2===0)post(s,side*(width-.56),blue,.056,.24,.045,2.7)
    if(i%3===0){
     post(s,edge,rail,.46,.145,.96,.145)
     post(s,edge,icy?blue:orange,1.21,.139,.57,.139)
     post(s,edge,cap,1.22,.155,.23,.155)
     post(s,edge,icy?blue:light,1.49,.16,.09,.16)
    }
    if(shore||p.k*side<-.004){
     post(s,edge*1.01,rail,.37,.18,.91,.18)
     // O guard-rail acompanha a largura do acostamento nas duas pontas de cada trecho.
     const half=span/72
     const left=side>0?lookout(s-half):0,right=side>0?lookout(s+half):0
     const run=span/36*(1-p.k*edge)
     post(s,side*width+(left+right)/2,rail,.68,.16,.24,Math.hypot(run,right-left)+.1,-Math.atan2(right-left,run))
    }
    if(i%6===0&&p.k*side<-.006){
     post(s,edge,rail,1.18,.11,2.42,.11)
     post(s,edge,bends[side<0?1:0],2.09,3.45,.95,.16,-side*.51)
    }
    if(shore)continue
    for(let layer=0;layer<3;layer++){
     const off=layer===0?13.8+rnd()*6:layer===1?22+rnd()*10:33+rnd()*17
     if(!layer&&rnd()<.28||s<164&&side>0&&s>92&&s<151)continue
     const q=at(s+rnd()*3,side*off),y=height(q.x,q.z,3)
     if(((q.x-lake.x)/lake.rx)**2+((q.z-lake.z)/lake.rz)**2<1.14)continue
     const h=(layer?8:5)+rnd()*(layer?16:10)
     const m=mesh(group,layer?low:pine,fir,q.x,y+(layer?1:0),q.z)
     m.rotation.y=rnd()*6.28;m.scale.setScalar(h)
     if(layer)m.castShadow=false
     else contact(group,q.x,q.z,h*.66,h*.66,y+.84)
    }
   }
  }
  for(const [s,mat,side] of [[55,marker,1],[272,vista,1],...warnings.map(([s,side])=>[s,caution,side])]){
   if(Math.floor(s/span)!==n)continue
   post(s,side*10.6,rail,1.47,.16,3,.16)
   post(s,side*10.6,mat,2.83,5.1,1.26,.16,side>0?-.26:Math.PI-.26)
  }
  batch(group);root.add(group)
  return {group,owned:[road]}
 }
 return {sector,pine,low,lakeShore}
}
