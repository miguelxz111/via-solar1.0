import * as T from 'three'
import {display} from './motion'
import {chassis} from './car'
import {rimScale,roofHeight} from './bodywork'
import {standard,flat,mesh,cube,ao,plane} from './util'
import {height,slope,cars,race} from './road'
// Os carros distantes dividem a mesma malha simples e usam a posição calculada na simulação.
export function fleet(scene){
 const root=new T.Group();scene.add(root)
 const tyre=new T.CylinderGeometry(.36,.36,.24,14);tyre.rotateZ(Math.PI/2)
 const hub=new T.CylinderGeometry(.21,.21,.255,12);hub.rotateZ(Math.PI/2)
 const make=(geo,mat,shadow=false)=>{
  const m=new T.InstancedMesh(geo,mat,260)
  m.castShadow=shadow;m.receiveShadow=shadow;m.frustumCulled=false;root.add(m);return m
 }
 // A mesma silhueta arredondada serve de base para a carroceria e para os vidros.
 function shell(cabin=false){
  const pts:number[]=[],idx:number[]=[]
  const outline=[[-.43,-.5],[.43,-.5],[.5,-.4],[.5,.33],[.435,.5],[-.435,.5],[-.5,.33],[-.5,-.4]]
  const cuts=cabin?[[-.5,1,0],[-.19,.84,1],[.26,.81,1],[.5,1,0]]:[[-.5,.91,.43],[-.39,1,.85],[-.2,1,.93],[.27,1,1],[.46,1,1],[.5,.93,.91]]
  for(const [j,[z,r,h]] of cuts.entries())for(let i=0;i<8;i++){
   const [x,y]=outline[i],a=j*8+i,b=j*8+(i+1)%8
   pts.push(x*r,Math.max(-.5,(y+.5)*h-.5),z)
   if(j)idx.push(a-8,b-8,b,a-8,b,a)
  }
  const end=(cuts.length-1)*8
  for(let i=1;i<7;i++)idx.push(0,i+1,i,end,end+i,end+i+1)
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);g.computeVertexNormals()
  return g
 }
 const body=make(shell(),standard(0xffffff,.29,.46),true),windows=make(shell(true),standard(0x1b263c,.19,.45),true)
 const details=make(cube,standard(0xffffff,.27,.47))
 const lamps=make(cube,flat(0xffffff)),tires=make(tyre,standard(0x13131a)),alloy=make(hub,standard(0xbcb9b3,.33,.75)),contact=make(plane,ao)
 const glass=make(cube,standard(0x191a23,.62))
 // Cada modelo de perto reaproveita os painéis da garagem, reunidos em uma malha.
 // Por instância, mudam a tinta e a intensidade da luz de freio.
 const paint=standard(0xffffff,.23,.45),trim=standard(0xffffff,.32,.41)
 paint.side=trim.side=T.DoubleSide;trim.vertexColors=true
 const glazing=standard(0x111c2c,.12,.31)
 glazing.side=T.DoubleSide
 const tail=flat(0xffffff),near=new Map()
 tail.side=T.DoubleSide
 const spokes=make(cube,standard(0x27232c,.34,.62))
 function detailed(id:number){
  if(near.has(id))return near.get(id)
  const source=chassis(id,true)
  const groups=[paint,trim,tail,glazing].map(material=>{
   const positions:number[]=[],normals:number[]=[],colors:number[]=[],indices:number[]=[]
   for(const part of source.body.children){
    const m=part.material
    const group=m===source.red?paint:m===source.rear?tail:m===source.glass?glazing:trim
    if(group!==material)continue
    part.updateMatrix()
    const geo=part.geometry.clone().applyMatrix4(part.matrix),base=positions.length/3
    const pos=geo.attributes.position,normal=geo.attributes.normal
    const color=m.map?new T.Color(0xffedcf):m.color
    for(let i=0;i<pos.count;i++){
     positions.push(pos.getX(i),pos.getY(i),pos.getZ(i))
     normals.push(normal.getX(i),normal.getY(i),normal.getZ(i))
     if(material===trim)colors.push(color.r,color.g,color.b)
    }
    for(let i=0;i<(geo.index?.count??pos.count);i++)indices.push(base+(geo.index?geo.index.getX(i):i))
    geo.dispose()
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
   if(colors.length)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   g.setIndex(indices)
   const inst=make(g,material,material===paint||material===glazing)
   if(material===paint||material===tail)inst.setColorAt(0,shade)
   inst.count=0
   return inst
  })
  const result={groups,width:source.model.scale.x}
  near.set(id,result)
  return result
 }
 const shade=new T.Color(),mat=new T.Matrix4(),model=new T.Object3D(),part=new T.Object3D()
 const ghostMat=new T.MeshBasicMaterial({color:0x80fff4,transparent:true,depthWrite:false})
 const ghost=new T.Group();scene.add(ghost)
 for(const [w,h,d,y] of [[1.98,.72,4.52,.57],[1.58,.52,2.48,1.07]]){
  const m=mesh(ghost,y>1?windows.geometry:body.geometry,ghostMat,0,y,.12)
  m.castShadow=false
  m.scale.set(w,h,d)
 }
 for(const x of [-.95,.95])for(const z of [-1.43,1.43])mesh(ghost,tyre,ghostMat,x,.36,z).castShadow=false
 // Prepara os modelos detalhados quando o pelotão entra em cena,
 // para evitar montar as peças quando o carro se aproxima.
 const detail=new WeakSet()
 let roster
 function prepare(drivers){
  if(!drivers.length||roster===drivers[0])return
  roster=drivers[0]
  for(const p of drivers)if(!(p.traffic&&p.car.id===3))detailed(p.car.id)
 }
 function draw(drivers,eye,sample,t,level){
  prepare(drivers)
  for(const m of root.children)m.count=0
  ghost.visible=!!sample
  if(sample){
   const [,x,z,a]=sample
   ghostMat.opacity=.04+.28*Math.min(1,Math.hypot(x-eye.x,z-eye.z)/4)
   ghost.position.set(x,height(x,z),z)
   ghost.rotation.set(Math.atan(slope(x,z,a)),-a,Math.atan(slope(x,z,a+1.57)),'YXZ')
   ghost.scale.z=cars[eye.id].base/2.86
  }
  for(const p of drivers){
   const c=display(p.car,t)
   const dist=(eye.x-c.x)**2+(eye.z-c.z)**2
   if(p.abandoned||dist>210**2||p.finish&&race.time-p.finish>2.6)continue
   model.position.set(c.x,height(c.x,c.z)+c.lift,c.z)
   model.rotation.set(slope(c.x,c.z,c.a)+c.pitch,-c.a,slope(c.x,c.z,c.a+1.57)+c.roll,'YXZ')
   model.scale.set(1,1,cars[c.id].base/2.86);model.updateMatrix()
   function add(m,x,y,z,w=1,h=1,d=1,col=0,tilt=0,turn=0){
    part.position.set(x,y,z);part.rotation.set(tilt,turn,0);part.scale.set(w,h,d);part.updateMatrix()
    m.setMatrixAt(m.count,mat.multiplyMatrices(model.matrix,part.matrix))
    if(col)m.setColorAt(m.count,shade.setHex(col))
    m.count++
   }
   const suv=c.id===4||c.id===2,bus=p.traffic&&c.id===3,roof=bus?2.2:roofHeight(c.id)
   const length=bus?3.65:suv?3.18:2.84
   const limit=[30,41,52][level]+(detail.has(p)?5:0)
   if(!bus&&dist<limit**2){
    detail.add(p)
    const {groups,width}=detailed(c.id)
    model.scale.x=width
    model.rotation.x+=.15*c.pitch
    model.updateMatrix()
    add(groups[0],0,.025,0,1,1,1,p.color)
    add(groups[1],0,.025,0)
    add(groups[2],0,.025,0,1,1,1,c.brake?0xff6434:0xfa0d19)
    add(groups[3],0,.025,0)
    model.rotation.x-=1.15*c.pitch;model.rotation.z-=c.roll
    model.updateMatrix()
    add(contact,0,.068,0,3.35,6.7,1,0,-1.57)
    for(const s of [-1,1])for(const z of [-1.43,1.43]){
     const steer=z<0?-c.steer:0
     const scale=2.86/cars[c.id].base
     add(tires,s*.913,.36,z,1,1,scale,0,0,steer)
     add(alloy,s*.919,.36,z,1,rimScale[c.id],scale*rimScale[c.id],0,0,steer)
     if(dist<19**2)for(let j=0;j<2;j++){
      part.position.set(.913*s,.36,z)
      part.rotation.set((z<0?c.spin:c.rearSpin)+j*Math.PI/2,steer,0,'YXZ')
      part.translateX(.137*s);part.scale.set(.016,.38,.052);part.updateMatrix()
      spokes.setMatrixAt(spokes.count++,mat.multiplyMatrices(model.matrix,part.matrix))
     }
    }
    part.rotation.order='XYZ'
    continue
   }
   detail.delete(p)
   add(body,0,.56,0,2,.78,4.45,p.color)
   add(windows,0,(roof+.86)/2,.19,1.85,roof-.86,length)
   add(details,0,roof,.283,1.49,.065,length*.46,p.color)
   if(dist<110**2){
    add(contact,0,.078,0,3.2,6,1,0,-1.57)
    add(glass,0,.685,2.223,1.79,.148,.047)
    add(glass,0,.292,-2.18,1.58,.19,.12)
    add(details,0,.474,2.24,.55,.149,.042,0xf8e3ae)
    add(glass,0,.922,2.09,1.82,.049,.19)
    add(glass,0,.31,2.246,1.95,.23,.087)
    for(const s of [-1,1]){
     add(details,s*.82,(roof+.84)*.5,.54,.052,roof-.84,.089,p.color)
     add(lamps,s*.55,.704,2.247,.59,c.brake?.19:.091,.043,c.brake?0xff7744:0xff121a)
     add(lamps,s*.65,.494,-2.186,.49,.076,.102,0xffedc7)
     for(const z of [-1.43,1.43]){
      add(tires,s*.963,.36,z,1,1,1,0,0,z<0?-c.steer:0)
      if(dist<48**2)add(alloy,s*.98,.36,z,1,1,1,0,0,z<0?-c.steer:0)
     }
    }
    if(!p.traffic&&c.id===1)add(glass,0,1.06,2,2,.068,.45)
   }
  }
  for(const m of root.children){m.visible=m.count>0;if(!m.visible)continue;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 }
 return {root,draw,ghost}
}
